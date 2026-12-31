'use strict';
(function(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var PREVIEW=!!window.ADITV_PREVIEW,TV=!!(window.webapis&&window.webapis.avplay);
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function safeImg(u){u=String(u||'');return /^(https?:|data:image\/)/i.test(u)?u:''}
function cssUrl(u){return "url('"+u.replace(/['\\()\s]/g,function(c){return '%'+c.charCodeAt(0).toString(16).padStart(2,'0')})+"')"}
var IC={flt:'<path d="M4 6h16M7 12h10M10 18h4"/>',ok:'<path d="M5 12.500l4.500 4.500L19 7.500"/>',bell:'<path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 2h-15zM10 21.500h4"/>',off:'<path d="M12 3v9M6.500 6.500a8 8 0 1 0 11 0"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14"/>',star:'<path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17l-5.6 3.2 1.2-6.3L3 9.6l6.3-.8z"/>',find:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',upd:'<path d="M20 11a8 8 0 0 0-14.5-4L3 9.500M3 4v5.500h5.500M4 13a8 8 0 0 0 14.500 4L21 14.500M21 20v-5.500h-5.500"/>',cog:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',x:'<path d="M5 5l14 14M19 5L5 19"/>',back:'<path d="M11 6l-6 6 6 6M5 12h14"/>',rw:'<path d="M11 6l-7 6 7 6zM20 6l-7 6 7 6z"/>',ff:'<path d="M13 6l7 6-7 6zM4 6l7 6-7 6z"/>',up:'<path d="M6 15l6-6 6 6"/>',dn:'<path d="M6 9l6 6 6-6"/>'};
function ic(n){return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>'}
/* ---------- pamiec ---------- */
function ls(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem('aditv.'+k));if(v===null)localStorage.removeItem('aditv.'+k);else localStorage.setItem('aditv.'+k,JSON.stringify(v));if(/^(fav|seen|sn|cont|pos)$/.test(k))synSoon()}catch(e){return null}}
function idb(mode,fn){return new Promise(function(ok){try{var q=indexedDB.open('aditv',1);q.onupgradeneeded=function(){q.result.createObjectStore('kv')};q.onerror=function(){ok(null)};q.onsuccess=function(){try{var tx=q.result.transaction('kv',mode),r=fn(tx.objectStore('kv'));tx.oncomplete=function(){ok(r.result);q.result.close()};tx.onerror=tx.onabort=function(){ok(null)}}catch(e){ok(null)}}}catch(e){ok(null)}})}
var acc=PREVIEW?null:ls('acc'),D=null,fav=ls('fav')||{},pos=ls('pos')||{},cont=ls('cont')||{},idx={},tab='home',seg='all',cat={live:'',vod:'',series:''},q='';
function key(i){return i.t+':'+i.id}
function index(){idx={};['live','vod','series'].forEach(function(t){RAW[t].forEach(function(i){idx[key(i)]=i;i.f=fold(i.n)})})}
function fold(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l')}
/* ---------- serwer (Xtream Codes) ---------- */
function api(a,act,extra){var u=a.url+'/player_api.php?username='+encodeURIComponent(a.user)+'&password='+encodeURIComponent(a.pass)+(act?'&action='+act:'')+(extra||'');
 return new Promise(function(ok,no){var x=new XMLHttpRequest();x.open('GET',u);x.timeout=90000;
  x.onload=function(){if(x.status===401||x.status===403)return no(new Error('Serwer odrzucił login lub hasło.'));if(x.status!==200)return no(new Error('Serwer odpowiedział błędem '+x.status+'.'));try{ok(JSON.parse(x.responseText))}catch(e){no(new Error('Serwer nie odpowiedział w formacie Xtream Codes. Sprawdź adres.'))}};
  x.onerror=function(){no(new Error('Brak połączenia z serwerem. Sprawdź adres i internet.'))};x.ontimeout=function(){no(new Error('Serwer nie odpowiada (minął czas).'))};x.send()})}
function yearOf(o,n){var m=String(o.releaseDate||o.release_date||o.year||'').match(/(19|20)\d\d/)||String(n).match(/\(((?:19|20)\d\d)\)/)||String(n).match(/[-–]\s*((?:19|20)\d\d)\s*$/);if(!m)return 0;m=m[0].match(/\d{4}/);return +m[0]}
function backdrop(o){var b=o&&o.backdrop_path;return safeImg(Array.isArray(b)?b[0]:b)}
function norm(t,o){var n=o.name||o.title||'Bez tytułu';return {t:t,id:String(t==='series'?o.series_id:o.stream_id),n:n,img:safeImg(t==='series'?o.cover:o.stream_icon),c:String(o.category_id||''),a:+(t==='series'?o.last_modified:o.added)||0,y:yearOf(o,n),r:+o.rating>0?String(o.rating):+o.rating_5based>0?String(o.rating_5based*2):'',x:o.container_extension||'mp4',p:o.plot||'',yt:ytId(o.youtube_trailer),tm:+(o.tmdb||o.tmdb_id)>0?String(o.tmdb||o.tmdb_id):'',b:backdrop(o),rd:String(o.releaseDate||o.release_date||''),ar:t==='live'?(+o.tv_archive?+o.tv_archive_duration||1:0):0}}
function fetchAll(a,old,step){return api(a).then(function(r){
  if(!r||!r.user_info||+r.user_info.auth===0)throw new Error('Serwer odrzucił login lub hasło.');
  if(r.user_info.status&&r.user_info.status!=='Active')throw new Error('Konto nieaktywne (status: '+r.user_info.status+').');
  var si=r.server_info||{},sm=String(si.time_now||'').match(/^(\d+)-(\d+)-(\d+) (\d+):(\d+):?(\d*)/),N={ts:Date.now(),tz:sm&&+si.timestamp_now?Math.round((Date.UTC(+sm[1],sm[2]-1,+sm[3],+sm[4],+sm[5],+sm[6]||0)/1e3-si.timestamp_now)/900)*900:null,cats:{},exp:+r.user_info.exp_date||0,con:r.user_info.max_connections||'',bad:[]},p=Promise.resolve();
  [['live','get_live_categories','get_live_streams','kanały'],['vod','get_vod_categories','get_vod_streams','filmy'],['series','get_series_categories','get_series','seriale']].forEach(function(s){
   p=p.then(function(){step('Pobieram '+s[3]+'…');return api(a,s[1])}).then(function(c){N.cats[s[0]]=(Array.isArray(c)?c:[]).map(function(k){return [String(k.category_id),k.category_name]});return api(a,s[2])})
    .then(function(l){if(!Array.isArray(l))throw 0;N[s[0]]=l.map(function(o){return norm(s[0],o)})})
    .catch(function(){N.bad.push(s[3]);N[s[0]]=old&&!old.demo?old[s[0]]:[];N.cats[s[0]]=old&&!old.demo?old.cats[s[0]]:N.cats[s[0]]||[]})});
  return p.then(function(){if(N.bad.length===3)throw new Error('Nie udało się pobrać żadnej listy.');return N})})}
var busy=false;
function update(){if(busy)return;appUpdate();
 if(D&&D.demo){busy=true;$('#upd').classList.add('busy');setTimeout(function(){busy=false;$('#upd').classList.remove('busy');D.ts=Date.now();toast('Lista aktualna (tryb demo)')},1200);return}
 if(!acc)return login();
 busy=true;$('#upd').classList.add('busy');var seen=idx;
 fetchAll(acc,RAW,function(m){toast(m,true)}).then(function(N){var c={live:0,vod:0,series:0};setData(N);['live','vod','series'].forEach(function(t){D[t].forEach(function(i){if(!vers(key(i)).some(function(o){return seen[key(o)]}))c[t]++})});
  toast((c.live+c.vod+c.series?'Zaktualizowano. Nowe filmy: '+c.vod+', seriale: '+c.series+', kanały: '+c.live:'Zaktualizowano, brak nowych pozycji')+(N.bad.length?'. Nie pobrano: '+N.bad.join(', '):''));SP.ts=0;SP.no=1;render();topLoad(true);epCheck(true);synGo()})
 .catch(function(e){toast(e.message)}).then(function(){busy=false;$('#upd').classList.remove('busy')})}
function setData(N){useData(N);if(!N.demo)idb('readwrite',function(s){return s.put(N,'data')})}
/* ---------- widok biblioteki: ukryte kategorie i laczenie wersji ----------
   RAW = wszystko z serwera (to zapisujemy), D = to, co widac. Ukryte kategorie pamietamy po nazwie, bo numery zmienia serwer. */
var RAW=null,hid=ls('hid')||{},grp={},rep={},cname={live:{},vod:{},series:{}},vq=ls('vq');
var TG='4k|uhd|fhd|full hd|hd|sd|hdr10|hdr|dv|hevc|[hx]\\.?26[45]|2160p?|1080p?|720p?|multi|lektor|napisy|dubbing|dub|sub|pl|cam|hdcam',LT=TG+'|en|eng|de|ger|fr|es|it|uk|us|tr|ru|nl|pt|ro|cz|sk|ua|ar|vip';
var R_BR=new RegExp('[\\[(]\\s*(?:(?:'+LT+'|(?:19|20)\\d\\d)[\\s,+/|.-]*)+[\\])]','gi'),R_PRE=new RegExp('^[\\s|\\[(]*(?:(?:'+LT+')(?![a-z0-9])[\\s+&/\\])-]*)+(?:[|:]\\s*|[-–]\\s+)','i'),R_SUF=new RegExp('(?:[\\s\\-|,.]+(?:'+TG+'))+\\s*$','i');
function strip(n,y){var s=String(n).replace(R_BR,' ').replace(R_PRE,'').replace(R_SUF,'');if(y)s=s.replace(new RegExp('[\\s\\-–]+'+y+'\\s*$'),'');s=s.replace(R_SUF,'').replace(/\s+/g,' ').trim();return s||String(n)}
function gkey(i){if(!i.gk)i.gk=(fold(strip(i.n,i.y)).replace(/[^a-z0-9\u0400-\u04ff\u3040-\u9fff\uac00-\ud7af]+/g,'')||i.n)+'|'+i.y;return i.gk}
function qual(i){function f(s){return /\b(4k|uhd|2160p?)\b/.test(s)?4:/\b(1080p?|fhd|full hd)\b/.test(s)?3:/\b(hdcam|cam)\b/.test(s)?0:/\b(720p?|hd)\b/.test(s)?2:-1}var q=f(fold(i.n));if(q<0)q=f(fold(cname[i.t][i.c]||''));return q<0?1:q}
function lng(i){var s=fold(i.n)+' '+fold(cname[i.t][i.c]||''),m;return /\blektor/.test(s)?'Lektor PL':/\bdub(bing)?\b/.test(s)?'Dubbing PL':/\bnapisy\b/.test(s)?'Napisy PL':/\bpl\b|\bpolsk/.test(s)?'PL':(m=s.match(/^\W*(?:4k\W+)?(en|eng|de|ger|fr|es|it|uk|us|tr|ru|nl|pt|ro|cz|sk|ua|ar)\s*[|:\-\]]/))?m[1].toUpperCase():''}
/* najpierw polska wersja, potem jakosc wybrana ostatnio, potem najlepsza */
function best(l){return l.map(function(i){var q=qual(i);return {i:i,s:(/PL$/.test(lng(i))?1e3:0)+(q===vq?100:0)+q*10}}).sort(function(a,b){return b.s-a.s||b.i.a-a.i.a}).map(function(x){return x.i})}
function build(){if(!RAW){D=null;return}D={};Object.keys(RAW).forEach(function(k){D[k]=RAW[k]});D.cats={};grp={};rep={};
 ['live','vod','series'].forEach(function(t){var h=hid[t]||{},no={},c=RAW.cats[t]||[];cname[t]={};c.forEach(function(x){cname[t][x[0]]=x[1];if(h[fold(x[1])])no[x[0]]=1});
  D.cats[t]=c.filter(function(x){return !no[x[0]]});if(cat[t]&&no[cat[t]])cat[t]='';var l=RAW[t].filter(function(i){return !no[i.c]});
  if(t==='live'){l.forEach(function(i){rep[key(i)]=key(i)});D.live=l;return}
  /* ten sam numer TMDB albo ten sam tytul i rok */
  var T={},N={},G=[];l.forEach(function(i){if(!i.tm)return;var g=T[i.tm],n=gkey(i);if(!g){g=T[i.tm]=[];G.push(g)}g.push(i);if(!N[n])N[n]=g});
  l.forEach(function(i){if(i.tm)return;var n=gkey(i),g=N[n];if(!g){g=N[n]=[];G.push(g)}g.push(i)});
  D[t]=G.map(function(g){if(g.length>1)g=best(g);var k=key(g[0]);g.forEach(function(i){rep[key(i)]=k});if(g.length>1)grp[k]=g;return g[0]})});
 topMatch()}
function useData(N){RAW=N;index();build()}
function vers(k){return grp[rep[k]]||(idx[k]?[idx[k]]:[])}
function isFav(k){return vers(k).some(function(i){return fav[key(i)]})}
function inCat(i,ok){return vers(key(i)).some(function(o){return ok(o.c)})}
function title(i){return grp[rep[key(i)]]?strip(i.n,i.y):i.n}
function verNames(l){var u={};return l.map(function(i){var n=[['Kinowa (CAM)','','HD','Full HD','4K'][qual(i)],lng(i)].filter(Boolean).join(' · ')||'Standard';u[n]=(u[n]||0)+1;return u[n]>1?n+' ('+u[n]+')':n})}
/* ---------- filtry i sortowanie (Filmy, Seriale) ---------- */
var flt={vod:{s:ls('srt_vod')||'add'},series:{s:ls('srt_series')||'add'}},SRT=[['add','Ostatnio dodane'],['rate','Najlepiej oceniane'],['year','Najnowsze premiery'],['az','A–Z']];
function yrs(){var y=new Date().getFullYear();return [['','Wszystkie'],[y+'-'+(y+1),String(y)],[(y-1)+'-'+(y-1),String(y-1)],['2020-'+(y-2),'2020–'+(y-2)],['2010-2019','2010–2019'],['2000-2009','2000–2009'],['1-1999','Starsze']]}
function rnum(i){return parseFloat(rate(i).replace(',','.'))||0}
function fltOn(t){var f=flt[t];return !!(f.y||f.r||f.u||f.q)}
function fltTxt(t){var f=flt[t],o=[];if(f.s!=='add')o.push(SRT.filter(function(x){return x[0]===f.s})[0][1]);if(f.y)o.push(yrs().filter(function(x){return x[0]===f.y})[0][1]);if(f.r)o.push('ocena od '+f.r);if(f.u)o.push('nieobejrzane');if(f.q)o.push('4K');return o.join(' · ')}
function fltRun(t,l){var f=flt[t],y=f.y&&f.y.split('-');l=l.filter(function(i){return (!y||i.y>=+y[0]&&i.y<=+y[1])&&(!f.r||rnum(i)>=f.r)&&(!f.u||!isSeen(i))&&(!f.q||vers(key(i)).some(function(v){return qual(v)===4}))});
 if(f.s==='az'){var c=window.Intl?new Intl.Collator('pl',{numeric:true}):null;return l.map(function(i){return [nice(i.n),i]}).sort(function(a,b){return c?c.compare(a[0],b[0]):a[0]<b[0]?-1:1}).map(function(x){return x[1]})}
 if(f.s==='rate')return l.map(function(i){return [rnum(i),i]}).sort(function(a,b){return b[0]-a[0]||b[1].a-a[1].a}).map(function(x){return x[1]});return l.sort(f.s==='year'?byFresh:byAdd)}
function catL(t){return cat[t]==='*fav'?favs(t).reverse():cat[t]?D[t].filter(function(i){return inCat(i,function(c){return c===cat[t]})}):D[t]}
function tit(n){var a=n%10,b=n%100;return n+(n===1?' tytuł':a>1&&a<5&&(b<12||b>14)?' tytuły':' tytułów')}
function fltPanel(t){var f=flt[t],ch=false,o=layer('dlg flt','<div role="dialog"></div>');
 function row(h,k,l){return '<div class="lk"><b>'+h+'</b>'+l.map(function(x){return '<button class="chip f'+(String(f[k]||'')===String(x[0])?' on':'')+'" data-fl="'+k+':'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>'}
 function draw(k){$('div',o.el).innerHTML='<h2>Filtry i sortowanie</h2>'+row('Kolejność','s',SRT)+row('Rok','y',yrs())+row('Ocena','r',[['','Każda'],[6,'od 6'],[7,'od 7'],[8,'od 8']])+row('Obejrzane','u',[['','Pokaż wszystko'],[1,'Tylko nieobejrzane']])+row('Jakość','q',[['','Każda'],[1,'Tylko 4K']])+'<div class="act"><button class="btn p f" data-close>Pokaż '+tit(fltRun(t,catL(t).slice()).length)+'</button>'+(fltTxt(t)?'<button class="btn f" data-fl="x:">Wyczyść</button>':'')+'</div>';foc(k&&$('[data-fl="'+k+'"]',o.el)||$('.btn.p',o.el))}
 o.el.addEventListener('click',function(e){var b=e.target.closest('[data-fl]');if(!b)return;var a=b.dataset.fl.split(':');ch=true;if(a[0]==='x')f=flt[t]={s:'add'};else f[a[0]]=a[1];if(!PREVIEW)ls('srt_'+t,f.s);draw(b.dataset.fl)});
 o.end=function(){if(!ch)return;render();o.prev=$('#view [data-flt]')};draw('s:'+f.s)}
/* ---------- wybor kategorii ---------- */
function catsPanel(t){t=t||(D[tab]&&RAW.cats[tab]?tab:'vod');var ch=false,o=layer('log','<div class="kat"><h1>Kategorie</h1><p>Odznacz to, czego nie oglądasz. Zniknie też z wyszukiwarki, Startu i nowości. Ulubione zostają.</p><div class="sg"></div><div class="act"></div><div class="kl"></div><button class="ic f x" data-close>'+ic('back')+'Gotowe</button></div>');
 function H(){return hid[t]=hid[t]||{}}
 function pl(c){return /\bpl\b|\bpol\b|polsk|poland/.test(fold(c[1]))}
 function all(fn){var h=hid[t]={};RAW.cats[t].forEach(function(c){if(fn(c))h[fold(c[1])]=1});ch=true;draw()}
 function draw(){var C=RAW.cats[t],h=H(),n={},on=0;RAW[t].forEach(function(i){n[i.c]=(n[i.c]||0)+1});C.forEach(function(c){if(!h[fold(c[1])])on++});
  $('.sg',o.el).innerHTML=chips([['live','Kanały'],['vod','Filmy'],['series','Seriale']],t,'kt');
  $('.act',o.el).innerHTML=(C.some(pl)&&!C.every(pl)?'<button class="btn f" data-all="pl">Zostaw tylko oznaczone PL</button>':'')+'<button class="btn f" data-all="1">Pokaż wszystkie</button><button class="btn f" data-all="0">Ukryj wszystkie</button><span class="cnt"></span>';
  $('.cnt',o.el).textContent='Widoczne: '+on+' z '+C.length;
  $('.kl',o.el).innerHTML=C.map(function(c,x){var v=!h[fold(c[1])];return '<button class="kt f'+(v?' on':'')+'" role="checkbox" aria-checked="'+v+'" data-ct="'+x+'"><b>'+esc(c[1])+'</b><i>'+(n[c[0]]||0)+'</i></button>'}).join('')||'<p>Serwer nie podał kategorii.</p>'}
 o.el.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset;
  if(d.kt){t=d.kt;draw();foc($('.sg .on',o.el))}
  else if(d.all){all(function(c){return d.all==='pl'?!pl(c):d.all==='0'});foc($('[data-all="'+d.all+'"]',o.el))}
  else if(d.ct){var h=H(),n=fold(RAW.cats[t][d.ct][1]);if(h[n])delete h[n];else h[n]=1;ch=true;var st=o.el.scrollTop;draw();o.el.scrollTop=st;foc($('[data-ct="'+d.ct+'"]',o.el))}});
 o.end=function(){if(!ch)return;ls('hid',hid);SP.ts=0;SP.no=1;build();render();o.prev=$('#view [data-cats]')||$('.tab.on')};
 draw();foc($('.kt',o.el)||$('.sg .on',o.el))}
/* ---------- nowe odcinki ulubionych i ogladanych seriali ---------- */
var eps=ls('eps')||{},epsOn=false;
function epList(r){var E=r&&r.episodes||{},S={};Object.keys(E).forEach(function(s){(E[s]||[]).forEach(function(e){var n=e.season||s;(S[n]=S[n]||[]).push({id:e.id,n:e.episode_num,t:e.title||'Odcinek '+e.episode_num,x:e.container_extension||'mp4',d:e.info&&e.info.duration||''})})});return S}
function epLab(S){var o=[];Object.keys(S).forEach(function(s){S[s].forEach(function(e){o.push(s+'x'+e.n)})});return o}
function epNew(k){return vers(k).some(function(i){var r=eps[key(i)];return r&&r.nw.length})}
function epMark(k,l){if(!l.length)return;var r=eps[k];if(!r){eps[k]={s:l,nw:[],ts:Date.now()};return}var h={};r.s.concat(r.nw).forEach(function(x){h[x]=1});r.nw=r.nw.filter(function(x){return l.indexOf(x)>=0}).concat(l.filter(function(x){return !h[x]}));r.ts=Date.now()}
/* otwarcie serialu: oddaje liste nowych i uznaje je za widziane */
function epSeen(k,l){epMark(k,l);var n=eps[k]?eps[k].nw.slice():[];vers(k).forEach(function(i){var r=eps[key(i)];if(r&&r.nw.length){r.s=r.s.concat(r.nw);r.nw=[]}});if(!fav[k]&&!cont[k])delete eps[k];if(!PREVIEW)ls('eps',eps);return n}
function epCheck(force){if(epsOn||P||PREVIEW||!acc||!D||D.demo)return;var u={},l=Object.keys(fav).concat(Object.keys(cont)).filter(function(k){return k.indexOf('series:')===0&&!u[k]&&(u[k]=1)});Object.keys(eps).forEach(function(k){if(!u[k])delete eps[k]});
 l=l.filter(function(k){return idx[k]&&(force===true||!eps[k]||Date.now()-eps[k].ts>216e5)}).slice(0,40);if(!l.length)return;epsOn=true;
 (function go(){if(!l.length||P||!acc){epsOn=false;ls('eps',eps);epDraw();return}var k=l.shift();api(acc,'get_series_info','&series_id='+encodeURIComponent(idx[k].id)).then(function(r){var S=epList(r),a=[];epMark(k,epLab(S));Object.keys(S).forEach(function(s){a=a.concat(S[s].map(function(e){return e.id}))});if(a.length)snSet(idx[k],a)}).catch(function(){}).then(function(){setTimeout(go,300)})})()}
function epRow(){var u={};return rowH('Nowe odcinki',Object.keys(eps).filter(function(k){return eps[k].nw.length&&idx[k]&&!u[rep[k]||k]&&(u[rep[k]||k]=1)}).map(function(k){return idx[rep[k]||k]}))}
function epDraw(){var b=$('#nep'),a=document.activeElement,k=a&&b&&b.contains(a)?a.dataset.k:'';if(b)b.innerHTML=epRow();if(k)foc($('[data-k="'+CSS.escape(k)+'"]',b)||$('.hero .f'));
 $$('#view .card.series').forEach(function(c){var i=idx[c.dataset.k],e=$('.new',c),t=i?newTxt(i):'';if(e&&!t)e.remove();else if(e)e.textContent=t;else if(t)c.insertAdjacentHTML('afterbegin','<span class="new">'+t+'</span>')})}
function newTxt(i){return i.t==='live'?'':i.t==='series'&&epNew(key(i))?'Nowe odcinki':isNew(i)?'Nowe':''}
setInterval(function(){epCheck()},6e5);
/* ---------- wylacznik czasowy ---------- */
var slp=null;
function slpTxt(){return !slp?'Wyłącznik':slp.ep?'Wyłącznik: po odcinku':'Wyłącznik: '+Math.max(1,Math.ceil((slp.at-Date.now())/6e4))+' min'}
function slpBtn(){var b=$('[data-p=sleep]');if(b&&b.textContent!==slpTxt())b.textContent=slpTxt()}
function sleepPanel(){function o(v,n,on){return '<button class="opt f'+(on?' on':'')+'" data-sl="'+v+'"><b>'+n+'</b></button>'}
 panel('<h3>Wyłącznik czasowy</h3><div class="gl">'+o('0','Wyłączony',!slp)+(P.ep?o('ep','Po tym odcinku',slp&&slp.ep):'')+[30,60,90].map(function(m){return o(m,'Za '+m+' minut',slp&&slp.m===m)}).join('')+'</div><p>Zatrzyma odtwarzanie i zapamięta miejsce. Telewizora nie wyłączy.</p><button class="btn f" data-x>Zamknij</button>','one')}
function setSleep(v){if(v==='now')return sleepNow();var w=slp;slp=v==='0'?null:v==='ep'?{ep:1}:{m:+v,at:Date.now()+v*6e4};slpBtn();toast(!slp?(w?'Wyłącznik wyłączony':'Bez wyłącznika'):slp.ep?'Zatrzymam po tym odcinku':'Zatrzymam za '+v+' minut')}
function sleepNow(){slp=null;var t=P&&!P.live&&P.t>60;stop();$('#toast').hidden=true;layer('night','<div><p>Wyłącznik czasowy zatrzymał odtwarzanie.'+(t?' Miejsce zapamiętane.':'')+'</p><button class="btn f" data-close>Wróć do Adi TV</button></div>');foc($('.night .f'))}
setInterval(function(){if(!slp||!slp.at)return;var r=slp.at-Date.now();if(!P){if(r<=0)slp=null;return}if(r<=0)return sleepNow();slpBtn();
 if(r<6e4&&!slp.w){slp.w=1;osd();panel('<h3>Za minutę zatrzymam odtwarzanie</h3><button class="btn p f" data-sl="0">Oglądaj dalej</button><button class="btn f" data-sl="now">Zatrzymaj teraz</button>','one')}},1000);
/* ---------- wyglad ---------- */
var TABS=[['home','Start'],['live','Kanały'],['sport','Sport'],['vod','Filmy'],['series','Seriale'],['added','Nowo dodane'],['fresh','Nowości'],['fav','Ulubione']];
var TN={live:'Kanał',vod:'Film',series:'Serial'};
function fb(i){return '<span class="fb">'+esc(title(i))+'</span>'}
function isNew(i){return i.a>Date.now()/1e3-7*86400}
/* ocena w skali 0-10, np. 7,4 */
function rate(i){var v=parseFloat(String(i.r).replace(',','.'));if(v>10&&v<=100)v/=10;return v>0&&v<=10?v.toFixed(1).replace('.',','):''}
function rateH(i){var v=i.t==='live'?'':rate(i);return v?'<span class="rt" aria-label="Ocena '+v+'">'+v+'</span>':''}
function card(i){return '<button class="card f '+i.t+'" data-k="'+esc(key(i))+'">'+(newTxt(i)?'<span class="new">'+newTxt(i)+'</span>':'')+rateH(i)+(isFav(key(i))?'<span class="hrt">'+ic('star')+'</span>':'')+'<span class="th">'+(i.img?'<img loading="lazy" alt="" src="'+esc(i.img)+'">':fb(i))+progH(i)+'</span><span class="nm">'+esc(title(i))+'</span>'+(i.t==='live'?'':'<span class="yr">'+TN[i.t]+(i.y?', '+i.y:'')+'</span>')+'</button>'}
function conts(){var u={};return Object.keys(cont).filter(function(k){return idx[k]}).sort(function(a,b){return cont[b].ts-cont[a].ts}).filter(function(k){var r=rep[k]||k;return !u[r]&&(u[r]=1)}).slice(0,20)}
function contRow(){var l=conts();return l.length?'<section><h2>Oglądaj dalej</h2><div class="row">'+l.map(function(k){var i=idx[k],c=cont[k],m=i.b||i.img;return '<button class="card cw f" data-k="'+esc(k)+'">'+rateH(i)+'<span class="th">'+(m?'<img loading="lazy" alt="" src="'+esc(m)+'">':fb(i))+'<span class="pb"><i style="width:'+(+c.p||0)+'%"></i></span></span><span class="nm">'+esc(title(i))+(c.e?', '+esc(c.e):'')+'</span></button>'}).join('')+'</div></section>':''}
function bgH(i){var m=i.b||i.img;return m?'<div class="bg'+(i.b?'':' soft')+'" style="background-image:'+esc(cssUrl(m))+'"></div>':''}
/* prawdziwy kadr do banera: filmy maja go dopiero w szczegolach */
/* kilka nowosci na zmiane; zmienia sie sam tylko wtedy, gdy nikt nic nie klika */
var HE=[],hn=0,hAct=0,hSw=0;
function heroList(){var n={vod:0,series:0};HE=mix(added,byAdd).filter(function(i){return (i.img||i.b)&&n[i.t]<4&&++n[i.t]}).slice(0,6);if(!HE.length)HE=mix(added,byAdd).slice(0,1);if(hn>=HE.length)hn=0;return HE[hn]}
function heroDraw(){var h=$('.hero'),i=HE[hn],a=document.activeElement;if(tab!=='home'||!h||!i)return;var s=a&&h.contains(a)?a.dataset.open?'[data-open]':a.dataset.tr?'[data-tr]':a.dataset.fav?'[data-fav]':'.f':'';h.outerHTML=hero(i);if(s)foc($('.hero '+s)||$('.hero .f'))}
function heroGo(n){if(HE.length<2)return;hn=(n+HE.length)%HE.length;hSw=Date.now();heroDraw();$('.hero').classList.add('in1');heroInfo(HE[hn])}
function heroSide(dir){var a=document.activeElement,h=a&&!P&&!L.length&&a.closest('.hero');if(!h||HE.length<2)return false;var b=$$('.f',h),x=b.indexOf(a);if(dir==='right'?x<b.length-1:x>0)return false;heroGo(hn+(dir==='right'?1:-1));b=$$('.hero .f');foc(dir==='right'?b[0]:b[b.length-1]);return true}
setInterval(function(){if(tab!=='home'||P||L.length||RM||document.hidden||!D||$('#view').scrollTop>150||Date.now()-Math.max(hAct,hSw)<9000)return;heroGo(hn+1)},1000);
['keydown','pointerdown','wheel'].forEach(function(n){document.addEventListener(n,function(){hAct=Date.now()},true)});
(function(){var x=null,y;document.addEventListener('touchstart',function(e){x=e.target.closest&&e.target.closest('.hero')?e.touches[0].clientX:null;y=e.touches[0].clientY},{passive:true});document.addEventListener('touchend',function(e){if(x===null)return;var t=e.changedTouches[0],d=t.clientX-x;x=null;if(Math.abs(d)>60&&Math.abs(d)>2*Math.abs(t.clientY-y))heroGo(hn+(d<0?1:-1))},{passive:true})})();
/* prawdziwy kadr i zwiastun: filmy maja je dopiero w szczegolach */
function heroInfo(i){if(i.hi)return;i.hi=1;function up(){if(HE[hn]===i&&!L.length)heroDraw()}
 if(D.demo){i.tr='demo';return up()}
 (i.t==='vod'?api(acc,'get_vod_info','&vod_id='+encodeURIComponent(i.id)).then(function(r){return r&&r.info||{}}).catch(function(){return {}}):Promise.resolve({})).then(function(n){if(!i.b)i.b=backdrop(n);i.p=i.p||n.plot||n.description||'';up();return trailer(i,n)}).then(function(id){if(id){i.tr=id;up()}}).catch(function(){})}
document.addEventListener('error',function(e){var m=e.target;if(m.tagName!=='IMG')return;var c=m.closest('[data-k]'),i=c&&idx[c.dataset.k];if(m.closest('.fc')){var ab=m.closest('[data-who]');m.outerHTML=face(ab?ab.dataset.who:$('.who h1')?$('.who h1').textContent:'','')}else if(i&&m.parentNode)m.outerHTML=fb(i);else m.style.visibility='hidden'},true);
function rowH(t,l){return l.length?'<section><h2>'+t+'</h2><div class="row">'+l.slice(0,24).map(card).join('')+'</div></section>':''}
function byAdd(a,b){return b.a-a.a}
function byFresh(a,b){return b.y-a.y||(b.rd>a.rd?1:b.rd<a.rd?-1:0)||b.a-a.a}
function added(t){return D[t].slice().sort(byAdd)}
function fresh(t){var y=new Date().getFullYear(),l=D[t].filter(function(i){return i.y>=y-1&&i.y<=y+1});return l.sort(byFresh)}
function mix(f,cmp){return f('vod').slice(0,600).concat(f('series').slice(0,600)).sort(cmp)}
function favs(t){var u={};return Object.keys(fav).sort(function(a,b){return fav[b]-fav[a]}).map(function(k){return idx[rep[k]||k]}).filter(function(i){return i&&(t?i.t===t:i.t!=='live')&&!u[key(i)]&&(u[key(i)]=1)})}
function like(t,re){var ok={};D.cats[t].forEach(function(c){if(re.test(fold(c[1])))ok[c[0]]=1});return D[t].filter(function(i){return inCat(i,function(c){return ok[c]})})}
function hero(i){return '<div class="hero" data-k="'+esc(key(i))+'">'+bgH(i)+'<div class="sh"></div>'+(i.img&&!i.b?'<img class="po" alt="" src="'+esc(i.img)+'">':'')+'<div class="tx"><div class="meta"><span class="ty '+i.t+'">'+TN[i.t]+'</span>'+(i.y?'<span>'+i.y+'</span>':'')+(rate(i)?'<span>Ocena '+rate(i)+'</span>':'')+'<span>Ostatnio dodane</span></div><h1>'+esc(title(i))+'</h1>'+(i.p?'<p>'+esc(i.p)+'</p>':'')+'<div class="act"><button class="btn p f" data-open="'+esc(key(i))+'">'+ic('play')+'Oglądaj</button><button class="btn f'+(isFav(key(i))?' on':'')+'" data-fav="'+esc(key(i))+'">'+ic('star')+'Ulubione</button>'+(i.tr?'<button class="btn f" data-tr="1">'+ic('play')+'Zwiastun</button>':'')+'</div></div>'+(HE.length>1?'<div class="dots">'+HE.map(function(x,n){return '<button data-hd="'+n+'" aria-label="Nowość '+(n+1)+'"'+(n===hn?' class="on"':'')+'></button>'}).join('')+'</div>':'')+'</div>'}
function empty(h,p){return '<div class="empty"><h2>'+h+'</h2><p>'+p+'</p></div>'}
var more=[],io=null;
function grid(l,el){more=l.slice();var g=document.createElement('div'),ch=tab==='live',mk=ch?chRow:card;g.className=ch?'chl':'grid'+(l[0]&&l[0].t==='live'?' lv':'');el.appendChild(g);var s=document.createElement('div');s.style.height='1px';el.appendChild(s);
 function add(){g.insertAdjacentHTML('beforeend',more.splice(0,60).map(mk).join(''));if(ch)epgWatch(g);if(!more.length&&io)io.disconnect()}
 if(io)io.disconnect();add();io=new IntersectionObserver(function(e){if(e[0].isIntersecting&&more.length)add()},{root:$('#view'),rootMargin:'1200px'});io.observe(s)}
function chips(list,on,attr){return '<div class="chips">'+list.map(function(c){return '<button class="chip f'+(c[0]===on?' on':'')+'" data-'+attr+'="'+esc(c[0])+'">'+(attr==='spf'&&!/^(live|all|rem)$/.test(c[0])?sik(c[0],''):'')+esc(c[1])+'</button>'}).join('')+'</div>'}
function render(keep){var v=$('#view'),st=v.scrollTop;
 v.className=tab==='home'?'home':'';$('#tabs').innerHTML=TABS.map(function(t){return '<button class="tab f'+(t[0]===tab?' on':'')+'" data-tab="'+t[0]+'">'+t[1]+'</button>'}).join('');
 if(io)io.disconnect();if(eio){eio.disconnect();eio=null}epgQ=epgQ.filter(function(j){return j.keep});if(!D){v.innerHTML='';return}
 if(tab==='home'){var A=[heroList()];v.innerHTML=(A[0]?hero(A[0]):'')+contRow()+rowH('Ostatnio oglądane kanały',rchList())+'<div id="nep">'+epRow()+'</div><div id="t10">'+topH()+'</div>'+rowH('Ulubione',favs())+rowH('Nowo dodane filmy',added('vod'))+rowH('Nowo dodane seriale',added('series'))+rowH('Nowości '+new Date().getFullYear(),mix(fresh,byFresh))+rowH('Sport',like('live',/sport/))+rowH('Bajki',like('live',/bajk|dzie|kids|anim/).slice(0,6).concat(like('vod',/bajk|dzie|kids|anim/).sort(byAdd).slice(0,10),like('series',/bajk|dzie|kids|anim/).sort(byAdd).slice(0,8)))+rowH('Kanały',D.live);if(A[0])heroInfo(A[0])}
 else if(tab==='sport'){v.innerHTML='<div class="pg"><h1>Sport</h1><p class="sub" id="spp"></p><div id="spb"></div></div>';sportProg();sportDraw();sportLoad()}
 else if(tab==='search'){v.innerHTML='<div class="pg"><h1>Szukaj</h1><div class="srch"><input class="f" id="q" type="search" autocomplete="off" placeholder="Tytuł filmu, serialu lub nazwa kanału" aria-label="Szukaj"></div><div id="res"></div></div>';$('#q').value=q;results();$('#q').addEventListener('input',function(){q=this.value;clearTimeout(results.t);results.t=setTimeout(results,250)})}
 else{var t=tab,l,h='<div class="pg"><h1>'+TABS.filter(function(x){return x[0]===t})[0][1]+'</h1>';
  if(D[t]){l=catL(t);if(t!=='live')l=fltRun(t,l.slice());h+=chips([['','Wszystkie']].concat(t==='live'?[['*fav','Ulubione']]:[],D.cats[t]),cat[t],'cat').replace('</button>','</button><button class="chip f cb" data-cats="'+t+'">'+ic('cog')+'Kategorie</button>'+(t==='live'?'':'<button class="chip f cb'+(fltTxt(t)?' fa':'')+'" data-flt="'+t+'">'+ic('flt')+'Filtry</button>'));if(t!=='live'&&fltTxt(t))h+='<p class="sub fs">'+esc(fltTxt(t))+(fltOn(t)?' ('+tit(l.length)+')':'')+'</p>'}
  else{var F=t==='added'?added:t==='fresh'?fresh:null,cm=t==='added'?byAdd:byFresh,sg=[['all','Wszystko'],['vod','Filmy'],['series','Seriale']];if(seg==='live')seg='all';
   h+='<p class="sub">'+(t==='added'?'Ostatnio wgrane na serwer, od najnowszych':t==='fresh'?'Premiery z ostatnich dwóch lat, od najnowszych':'Filmy i seriale oznaczone gwiazdką. Ulubione kanały są w zakładce Kanały.')+'</p>'+chips(sg,seg,'seg');l=F?(seg==='all'?mix(F,cm):F(seg)):favs(seg==='all'?'':seg)}
  v.innerHTML=h+'</div>';if(l.length)grid(l,v);else v.insertAdjacentHTML('beforeend',flt[t]&&fltOn(t)?empty('Żaden tytuł nie pasuje','Zmień albo wyczyść filtry.'):cat[t]==='*fav'?empty('Dodaj swoje ulubione kanały','Wybierz Wszystkie i naciśnij gwiazdkę obok kanału.'):t==='fav'?empty('Tu trafią Twoje ulubione','Otwórz film lub serial i wybierz gwiazdkę.'):empty('Nic tu jeszcze nie ma','Wybierz inną kategorię, sprawdź ukryte w Kategoriach albo naciśnij Aktualizuj.'))}
 v.scrollTop=keep?st:0}
function results(){var r=$('#res');if(!r)return;var s=fold(q.trim());if(s.length<2){r.innerHTML='<p class="sub">Wpisz co najmniej 2 litery.</p>';return}
 function f(t){return D[t].filter(function(i){return i.f.indexOf(s)>=0})}r.innerHTML=rowH('Filmy',f('vod'))+rowH('Seriale',f('series'))+rowH('Kanały',f('live'))||empty('Brak wyników','Spróbuj krótszego fragmentu tytułu.')}
function toast(m,stay){var t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true},stay?90000:5000)}
/* ---------- warstwy ---------- */
var L=[];
function layer(cls,html){var e=document.createElement('div');e.className='layer '+cls;e.innerHTML=html;var o={el:e,prev:document.activeElement,pk:document.activeElement&&document.activeElement.dataset.k};L.push(o);$('#layers').appendChild(e);return o}
function closeTop(){var o=L.pop();if(!o)return;if(o.end)o.end();o.el.remove();var p=o.prev&&document.contains(o.prev)?o.prev:o.pk&&$('[data-k="'+CSS.escape(o.pk)+'"]');if(p)p.focus({preventScroll:true})}
function foc(e){if(e)e.focus({preventScroll:true})}
function toggleFav(k){var was=isFav(k);if(was)vers(k).forEach(function(i){delete fav[key(i)]});else{fav[k]=Date.now();if(k.indexOf('series:')===0)setTimeout(epCheck,1500)}ls('fav',fav);toast(!was?'Dodano do ulubionych':'Usunięto z ulubionych');$$('[data-fav]').forEach(function(b){if((rep[b.dataset.fav]||b.dataset.fav)===(rep[k]||k))b.classList.toggle('on',!was)});
 if(tab==='live'&&cat.live!=='*fav')return;var a=document.activeElement,inV=a&&$('#view').contains(a),rn=inV&&a.classList.contains('fvb')?$$('.fvb').indexOf(a):-1;render(true);if(rn>=0){var R=$$('.fvb');return foc(R[Math.min(rn,R.length-1)]||$('#view .chip.on'))}if(inV)foc($('#view [data-fav="'+CSS.escape(k)+'"]'))}
function hms(s){s=Math.max(0,Math.floor(s));var h=Math.floor(s/3600),m=Math.floor(s/60)%60,z=s%60;return (h?h+':':'')+(h&&m<10?'0':'')+m+':'+(z<10?'0':'')+z}
function open(k,ex){var i=idx[k];if(!i)return;if(i.t==='live')return play(i);
 var V=vers(k);if(!ex&&V.length>1){var c0=V.filter(function(v){return cont[key(v)]}).sort(function(a,b){return cont[key(b)].ts-cont[key(a)].ts})[0];if(c0){i=c0;k=key(i)}}
 var vn=verNames(V),o=layer('det','<button class="ic f x" data-close>'+ic('back')+'Wróć</button>'+'<div class="bk">'+bgH(i)+'<div class="sh"></div></div><div class="in" data-k="'+esc(k)+'"><div class="po">'+(i.img?'<img alt="" src="'+esc(i.img)+'">':fb(i))+'</div><div><div class="meta"><span class="ty '+i.t+'">'+TN[i.t]+'</span>'+(i.y?'<span>'+i.y+'</span>':'')+(rate(i)?'<span>Ocena '+rate(i)+'</span>':'')+'<span class="du"></span><span class="rs"></span></div><p class="brs"></p><h1>'+esc(title(i))+'</h1>'+(V.length>1?'<div class="vr"><span>Wersja</span>'+V.map(function(v,n){return '<button class="chip f'+(v===i?' on':'')+'" data-ver="'+esc(key(v))+'">'+esc(vn[n])+'</button>'}).join('')+'</div>':'')+'<div class="act"><span class="go"></span><button class="btn f'+(isFav(k)?' on':'')+'" data-fav="'+esc(k)+'">'+ic('star')+'Ulubione</button>'+(i.t==='vod'?'<button class="btn f" data-sn>'+ic('ok')+'<span></span></button>':'')+'</div><div class="tk"></div><p class="pl">'+esc(i.p)+'</p><p class="cr"></p><div class="ser"></div></div></div><div class="cst"></div><div class="sim"></div>');
 function draw(){var P=pos[k]||V.map(function(v){return pos[key(v)]}).filter(Boolean)[0]||0,g=$('.go',o.el),b=$('[data-sn]',o.el);if(!b)return;g.innerHTML='<button class="btn p f" data-go="'+(P?'r':'0')+'">'+ic('play')+(P?'Wznów od '+hms(P):isSeen(i)?'Obejrzyj ponownie':'Oglądaj')+'</button>'+(P?'<button class="btn f" data-go="0">Od początku</button>':'');b.classList.toggle('on',isSeen(i));$('span',b).textContent=isSeen(i)?'Obejrzane':'Oznacz obejrzane';
  $$('[data-go]',g).forEach(function(b){b.onclick=function(){play(i,null,b.dataset.go==='r'?P:0)}})}
 if(i.t==='vod'){draw();trkBox(o,i);o.rd=function(){draw();if(o.tk)o.tk()};$('[data-sn]',o.el).onclick=function(){var on=!isSeen(i);V.forEach(function(v){if(!on)seenSet(key(v),false);else{delete pos[key(v)];delete cont[key(v)]}});if(on){seenSet(k,true);ls('pos',pos);ls('cont',cont)}draw();progDraw(i)}}
 foc($('.act .f',o.el));
 $$('[data-ver]',o.el).forEach(function(b){b.onclick=function(){var v=b.dataset.ver;vq=qual(idx[v]);ls('vq',vq);if(v===k)return;closeTop();open(v,true);foc($('.det .vr .on'))}});
 if(i.t==='series')o.end=epDraw;
 function fill(n){trailerBtn(o,i,n);simShow(o,i,n);castLoad(o,i,n);if(!n)return;var V=Array.isArray(n.video)?n.video[0]:n.video;if(V&&+V.width&&+V.height){var R=[+V.width,+V.height,codec(V.codec_name)];$('.rs',o.el).innerHTML='<b class="q">'+resName(R[0],R[1])+'</b>'+R[0]+'×'+R[1];$('.brs',o.el).textContent=bars(R)}if(n.plot||n.description)$('.pl',o.el).textContent=n.plot||n.description;$('.cr',o.el).textContent=n.genre||'';if(n.duration&&i.t==='vod')$('.du',o.el).textContent=n.duration}
 if(D.demo){i.yt='demo';trailerBtn(o,i,null);simShow(o,i,null);if(i.t==='series')fill({genre:'Kryminał',cast:'Maria Zielona, Jan Wysoki, Ola Kwiat'});if(i.t==='vod')fill({genre:'Przygodowy',cast:'Jan Wysoki, Ola Kwiat, Piotr Morski, Ewa Leśna',video:/4K/.test(i.n)||V.length<2?{width:3840,height:1600,codec_name:'hevc'}:{width:1920,height:800,codec_name:'h264'}})}
 if(i.t==='vod'){if(!D.demo)api(acc,'get_vod_info','&vod_id='+encodeURIComponent(i.id)).then(function(r){fill(r&&r.info||{})}).catch(function(){fill({})})}
 else if(D.demo)seasons(o,i,Demo.info());
 else{$('.ser',o.el).textContent='Pobieram odcinki…';api(acc,'get_series_info','&series_id='+encodeURIComponent(i.id)).then(function(r){fill(r.info||{});seasons(o,i,epList(r))}).catch(function(e){$('.ser',o.el).textContent=e.message||'Nie udało się pobrać odcinków.'})}}
function seasons(o,i,S){var box=$('.ser',o.el),ks=Object.keys(S),all=[];if(!ks.length){box.textContent='Serwer nie podał odcinków.';return}ks.forEach(function(s){all=all.concat(S[s])});var nw=epSeen(key(i),epLab(S));
 var cur,ids=all.map(function(e){return e.id});
 function draw(s){cur=s;var done=S[s].every(function(e){return seen['ep:'+e.id]});box.innerHTML=chips(ks.map(function(k){return [k,'Sezon '+k+(S[k].every(function(e){return seen['ep:'+e.id]})?' ✓':nw.some(function(x){return x.slice(0,x.lastIndexOf('x'))===String(k)})?' · nowe':'')]}),s,'sz')+'<div class="eps">'+S[s].map(function(e){var z='ep:'+e.id,d=secs(e.d),w=seen[z],p=pos[z]&&d?Math.min(100,pos[z]/d*100):0;return '<button class="ep f'+(w?' sn':'')+'" data-e="'+all.indexOf(e)+'"><b>'+(w?ic('ok'):esc(e.n))+'</b><span>'+(w?esc(e.n)+'. ':'')+esc(e.t)+(nw.indexOf(s+'x'+e.n)>=0?'<em>Nowy</em>':'')+(p?'<span class="bt"><i style="width:'+p+'%"></i></span>':'')+'</span><i>'+(pos[z]?'od '+hms(pos[z]):esc(e.d))+'</i></button>'}).join('')+'</div><button class="btn f sall">'+(done?'Oznacz sezon jako nieobejrzany':'Oznacz sezon jako obejrzany')+'</button>';
  $$('[data-sz]',box).forEach(function(b){b.onclick=function(){draw(b.dataset.sz);foc($('.chip.on',box))}});$$('[data-e]',box).forEach(function(b){b.onclick=function(){go(+b.dataset.e)}});
  $('.sall',box).onclick=function(){S[s].forEach(function(e){seenSet('ep:'+e.id,!done);if(!done)delete pos['ep:'+e.id]});ls('pos',pos);var c=cont[key(i)];if(!done&&c&&S[s].some(function(e){return String(e.id)===String(c.id)})){delete cont[key(i)];ls('cont',cont)}head();draw(s);foc($('.sall',box))}}
 function go(n){play(i,{l:all,n:n},pos['ep:'+all[n].id]||0)}
 function seasOf(n){return ks.filter(function(s){return S[s].indexOf(all[n])>=0})[0]}
 function head(){snSet(i,ids);progDraw(i);var n=epNext(i,all),g=$('.go',o.el);if(!g)return n;var e=all[n],s=e&&seasOf(n);g.innerHTML='<button class="btn p f">'+ic('play')+(e?(pos['ep:'+e.id]?'Wznów':n?'Oglądaj dalej':'Oglądaj')+': S'+esc(s)+' O'+esc(e.n):'Obejrzane, zacznij od nowa')+'</button>';$('.btn',g).onclick=function(){go(e?n:0)};return n}
 var n0=head();trkBox(o,i,all[Math.max(0,n0)]);draw(n0>0?seasOf(n0):nw.length?nw[0].slice(0,nw[0].lastIndexOf('x')):ks[0]);
 o.rd=function(){var n=head(),a=$('#layers')&&document.activeElement;nw=[];draw(n>=0?seasOf(n):cur);trkBox(o,i,all[Math.max(0,n)]);if(!document.contains(a)||a===document.body)foc($('.go .btn',o.el))};
 var af=document.activeElement;if(L[L.length-1]===o&&(!af||af===document.body||af.dataset.fav))foc($('.go .btn',o.el))}
/* ---------- logowanie i ustawienia ---------- */
function login(){var a=acc||{},o=layer('log','<form><h1>Podłącz swoje IPTV</h1><p>'+(PREVIEW?'To tylko podgląd wyglądu. Dane wpiszesz dopiero w aplikacji na telewizorze.':'Dane Xtream Codes od dostawcy. Zostają tylko na tym telewizorze.')+'</p><label>Adres serwera<input class="f" name="url" inputmode="url" autocapitalize="off" autocomplete="off" placeholder="https://adres-serwera"></label><label>Login<input class="f" name="user" autocapitalize="off" autocomplete="off"></label><label>Hasło<input class="f" name="pass" type="password" autocomplete="off"></label><p class="err" role="alert"></p><div class="act" style="margin:0"><button class="btn p f" type="submit">Połącz</button><button class="btn f" type="button" data-demo>Zobacz demo</button>'+(D?'<button class="btn f" type="button" data-close>Wróć</button>':'')+'</div></form>'),f=$('form',o.el);
 f.url.value=a.url||'';f.user.value=a.user||'';if(PREVIEW)$$('input',f).forEach(function(i){i.disabled=true});
 $('[data-demo]',f).onclick=function(){useData(Demo.make());L.length=0;$('#layers').innerHTML='';tab='home';render();foc($('.hero .f'))};
 f.onsubmit=function(e){e.preventDefault();var er=$('.err',f);if(PREVIEW){er.textContent='W podglądzie logowanie jest wyłączone.';return}
  if(busy)return;var u=f.url.value.trim().replace(/\/(player_api|get)\.php.*$/,'').replace(/\/+$/,'');if(u&&!/^https?:\/\//i.test(u))u='http://'+u;var n={url:u,user:f.user.value.trim(),pass:f.pass.value};if(!n.url||!n.user||!n.pass){er.textContent='Uzupełnij adres, login i hasło.';return}
  busy=true;er.textContent='Łączę…';fetchAll(n,null,function(m){er.textContent=m}).then(function(N){acc=n;ls('acc',n);setData(N);L.length=0;$('#layers').innerHTML='';tab='home';render();foc($('#view .f')||$('.tab'));toast('Gotowe. Filmy: '+N.vod.length+', seriale: '+N.series.length+', kanały: '+N.live.length);topLoad(true);synGo()}).catch(function(x){er.textContent=x.message}).then(function(){busy=false})};
 foc(PREVIEW?$('[data-demo]',f):f.url)}
function settings(){if(!D)return login();var d=function(t){return t?new Date(t).toLocaleString('pl-PL',{dateStyle:'medium',timeStyle:'short'}):'brak danych'},o=layer('log','<div class="set"><h1 style="font-size:3.4rem">Ustawienia</h1><div><div class="kv"><span>Serwer</span><b>'+esc(D.demo?'tryb demo':acc.url)+'</b></div><div class="kv"><span>Ostatnia aktualizacja</span><b>'+d(D.ts)+'</b></div>'+(D.demo?'':'<div class="kv"><span>Konto ważne do</span><b>'+(D.exp?d(D.exp*1e3):'bez terminu')+'</b></div>')+'<div class="kv"><span>Wersja aplikacji</span><b>'+esc(UPD?UPD.v+', aktualizuje się sama':'podgląd')+'</b></div>'+(UPD?'<div class="kv"><span>Dane uruchomienia</span><b style="overflow-wrap:anywhere">'+esc(RA.slice(0,300)||'brak')+'</b></div>':'')+'<div class="kv"><span>W bibliotece</span><b>'+D.vod.length+' filmów, '+D.series.length+' seriali, '+D.live.length+' kanałów</b></div>'+(D.demo?'':'<div class="kv"><span>Synchronizacja</span><b>'+esc(synTxt())+'</b></div>')+'</div><div class="act"><button class="btn p f" data-chg>'+(D.demo?'Podłącz IPTV':'Zmień serwer')+'</button>'+'<button class="btn f" data-kats>Kategorie</button><button class="btn f" data-top>'+(ls('tmdb')?'Klucz Top 10':'Włącz Top 10')+'</button>'+(D.demo?'':'<button class="btn f" data-syn>Synchronizacja</button><button class="btn f" data-out>Wyloguj i usuń dane</button>')+'<button class="btn f" data-close>Wróć</button></div></div>');
 $('[data-kats]',o.el).onclick=function(){closeTop();catsPanel()};$('[data-chg]',o.el).onclick=function(){closeTop();login()};$('[data-top]',o.el).onclick=function(){if(D.demo&&!PREVIEW)return toast('Najpierw podłącz swoje IPTV');closeTop();topKey()};var sy=$('[data-syn]',o.el);if(sy)sy.onclick=function(){closeTop();synPanel()};var b=$('[data-out]',o.el);if(b)b.onclick=function(){ask('Wylogować i usunąć dane logowania z telewizora?','Ulubione zostaną.','Wyloguj',function(){acc=null;ls('acc',null);RAW=null;idb('readwrite',function(s){return s.delete('data')});D=null;idx={};L.length=0;$('#layers').innerHTML='';render();login()})};foc($('.btn',o.el))}
function ask(h,p,y,fn){var o=layer('dlg','<div role="dialog"><h2>'+h+'</h2><p style="color:var(--dim);margin-top:.8rem">'+p+'</p><div class="act"><button class="btn p f" data-y>'+y+'</button><button class="btn f" data-close>Anuluj</button></div></div>');$('[data-y]',o.el).onclick=function(){closeTop();fn()};foc($('[data-close]',o.el))}
/* ---------- Top 10 (ranking tygodnia z TMDB, tylko tytuly z Twojego IPTV) ---------- */
var top10=ls('top')||{ts:0,raw:null,m:{vod:[],series:[]}},topBusy=null,topV={},topO=ls('topo')||'rate',TOPO=[['rate','Najlepiej oceniane'],['year','Najnowsze'],['pop','Najpopularniejsze']];
function tmdb(path,k){return new Promise(function(ok,no){var x=new XMLHttpRequest();x.open('GET','https://api.themoviedb.org/3/'+path+(path.indexOf('?')<0?'?':'&')+'api_key='+encodeURIComponent(k));x.timeout=20000;
 x.onload=function(){if(x.status===401)return no(new Error('TMDB odrzuciło klucz. Sprawdź, czy jest dobrze przepisany.'));if(x.status!==200)return no(new Error('TMDB odpowiedziało błędem '+x.status+'.'));try{ok(JSON.parse(x.responseText))}catch(e){no(new Error('TMDB przysłało błędną odpowiedź.'))}};
 x.onerror=x.ontimeout=function(){no(new Error('Brak połączenia z TMDB. Sprawdź internet.'))};x.send()})}
/* nazwy w IPTV miewaja dopiski: "PL - Tytul (2026) [4K]", "Tytul / Original" */
function names(n){var s=fold(n).replace(/\[[^\]]*\]|\([^)]*\)/g,' ').replace(/(\s+(4k|uhd|fhd|hd|hevc|multi|lektor|napisy|dubbing|pl))+\s*$/,'').replace(/[-–\s]\s*(19|20)\d\d\s*$/,''),o={};
 [s,s.replace(/^\s*[a-z0-9+]{2,5}([\s\-]+[a-z0-9+]{2,3})?\s*(\||:|\s[-–]\s|[-–]\s)\s*/,'')].forEach(function(v){[v].concat(v.split(/\s[\/|]\s/)).forEach(function(w){w=w.replace(/\b(4k|uhd|fhd|hd|hevc|multi|lektor|napisy|dubbing|pl)\b\s*$/g,'').replace(/[^a-z0-9\u0400-\u04ff\u3040-\u9fff\uac00-\ud7af]+/g,'');if(w)o[w]=1})});return Object.keys(o)}
function match(t,raw){var want={},hit=[],ids={};raw.forEach(function(r,n){ids[r[0]]=n;[r[1],r[2]].forEach(function(x){names(x||'').forEach(function(w){(want[w]=want[w]||[]).push(n)})})});
 function put(n,i,sc){if(/\bpl\b|lektor|dubbing/.test(i.f))sc+=.5;var h=hit[n];if(!h||sc>h.sc||sc===h.sc&&i.a>h.i.a)hit[n]={i:i,sc:sc}}
 D[t].forEach(function(i){if(i.tm){if(ids[i.tm]!==undefined)put(ids[i.tm],i,4);return}
  var seen={};names(i.n).forEach(function(w){if(want.hasOwnProperty(w))want[w].forEach(function(n){if(seen[n])return;seen[n]=1;var y=+raw[n][3],d=i.y&&y?Math.abs(i.y-y):-1;if(d<=1)put(n,i,d===0?3:d===1?2:1)})})});
 var used={};hit.forEach(function(h,n){if(h&&raw[n][4]!==undefined)topV[key(h.i)]=[raw[n][4],raw[n][5]]});return hit.filter(function(h){var k=h&&key(h.i);return k&&!used[k]&&(used[k]=1)}).map(function(h){return key(h.i)})}
function topMatch(){if(!D||D.demo||!top10.raw)return;top10.m={vod:match('vod',top10.raw.vod),series:match('series',top10.raw.series)};ls('top',top10);topDraw()}
function topGet(k){function list(t,p){var l=[],q=Promise.resolve();[1,2,3,4,5].forEach(function(n){q=q.then(function(){return tmdb('trending/'+p+'/week?language=pl-PL&page='+n,k)}).then(function(r){(r.results||[]).forEach(function(o){l.push([String(o.id),o.title||o.name||'',o.original_title||o.original_name||'',String(o.release_date||o.first_air_date||'').slice(0,4),+o.vote_average||0,+o.vote_count||0])})})});return q.then(function(){return l})}
 return list('vod','movie').then(function(v){return list('series','tv').then(function(s){return {vod:v,series:s}})})}
function topLoad(force){var k=ls('tmdb');if(!k||PREVIEW||!D||D.demo||topBusy||!force&&Date.now()-top10.ts<864e5&&!(top10.raw&&top10.raw.vod&&top10.raw.vod[0]&&top10.raw.vod[0][4]===undefined))return;
 topBusy=topGet(k).then(function(r){if(ls('tmdb')!==k)return;top10={ts:Date.now(),raw:r,m:{}};topMatch()}).catch(function(){}).then(function(){topBusy=null})}
function cardT(k,n){return card(idx[k]).replace('class="card f','class="card t10 f').replace('">','"><span class="rk" aria-label="Miejsce '+(n+1)+'">'+(n+1)+'</span>')}
/* kandydaci to popularne w tym tygodniu tytuly z biblioteki; ocena z garstki glosow nie wygrywa rankingu */
function topR(k){var v=topV[k];return v&&v[1]<20?0:rnum(idx[k])||v&&v[0]||0}
function topH(){var m=D.demo?D.top:ls('tmdb')?top10.m:null;if(!m)return '';var h=[['vod','Top 10 filmów'],['series','Top 10 seriali']].map(function(s){var u={},l=(m[s[0]]||[]).map(function(k){return rep[k]}).filter(function(k){return k&&idx[k]&&!u[k]&&(u[k]=1)}).map(function(k,n){return {k:k,n:n,r:topR(k),y:+idx[k].y||0}});
 l.sort(function(a,b){return (topO==='rate'?b.r-a.r||b.y-a.y:topO==='year'?b.y-a.y||b.r-a.r:0)||a.n-b.n});l=l.slice(0,10).map(function(x){return x.k});return l.length?'<section><h2>'+s[1]+'</h2><div class="row">'+l.map(cardT).join('')+'</div></section>':''}).join('');return h?'<section class="tos"><h2>Ranking tygodnia</h2>'+chips(TOPO,topO,'topo')+'</section>'+h:''}
function topDraw(){var b=$('#t10');if(!b)return;var a=document.activeElement,k=a&&b.contains(a)?a.dataset.k:'',c=a&&b.contains(a)&&a.dataset.topo;b.innerHTML=topH();if(c)return foc($('.chip.on',b));if(k)foc($('[data-k="'+CSS.escape(k)+'"]',b)||$('.hero .f'))}
function topKey(){var o=layer('log','<form><h1>Top 10</h1><p>'+(PREVIEW?'To tylko podgląd. Klucz wpiszesz w aplikacji na telewizorze.':'Wpisz darmowy klucz API z themoviedb.org (32 znaki). Zostaje tylko na tym telewizorze. Puste pole wyłącza ranking.')+'</p><label>Klucz API<input class="f" name="k" autocapitalize="off" autocomplete="off" spellcheck="false"></label><p class="err" role="alert"></p><div class="act" style="margin:0"><button class="btn p f" type="submit">Zapisz</button><button class="btn f" type="button" data-close>Wróć</button></div><p>Dane: TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</p></form>'),f=$('form',o.el),er=$('.err',f),wait=false;
 f.k.value=ls('tmdb')||'';f.k.disabled=PREVIEW;foc(PREVIEW?$('[data-close]',f):f.k);
 f.onsubmit=function(e){e.preventDefault();if(PREVIEW||wait)return;var k=f.k.value.trim().toLowerCase();
  if(!k){ls('tmdb',null);closeTop();topDraw();return toast('Top 10 wyłączone')}
  if(!/^[0-9a-f]{32}$/.test(k)){er.textContent='Klucz ma 32 znaki: cyfry i litery od a do f.';return}
  wait=true;er.textContent='Pobieram ranking…';topGet(k).then(function(r){ls('tmdb',k);top10={ts:Date.now(),raw:r,m:{}};topMatch();if(L[L.length-1]===o)closeTop();toast('Top 10 gotowe. W Twoim IPTV znaleziono filmy: '+(top10.m.vod||[]).length+', seriale: '+(top10.m.series||[]).length)}).catch(function(x){er.textContent=x.message}).then(function(){wait=false})}}
/* ---------- program TV (EPG) ---------- */
var epgC={},epgQ=[],epgN=0,eio=null;
function un64(s){try{return decodeURIComponent(escape(atob(s)))}catch(e){return String(s||'')}}
function hm(t){var d=new Date(t*1e3),m=d.getMinutes();return d.getHours()+':'+(m<10?'0':'')+m}
function day(t){var a=new Date(),b=new Date(t*1e3);return a.getDate()===b.getDate()?'':['nd.','pn.','wt.','śr.','cz.','pt.','sb.'][b.getDay()]+' '}
function epgPump(){while(epgN<2&&epgQ.length){(function(j){epgN++;if(j.full)return epgTable(j).then(function(l){epgN--;j.ok(l);epgPump()});api(acc,'get_short_epg','&stream_id='+encodeURIComponent(j.i.id)+'&limit='+j.n).then(function(r){return (r&&r.epg_listings||[]).map(function(p){return {s:+p.start_timestamp||0,e:+p.stop_timestamp||0,t:un64(p.title),d:un64(p.description)}}).filter(function(p){return p.s&&p.e>p.s}).sort(function(a,b){return a.s-b.s})}).catch(function(){return null}).then(function(l){epgN--;var o=epgC[j.i.id];epgC[j.i.id]={ts:Date.now(),n:j.n,l:l||o&&o.l||[]};j.ok(epgC[j.i.id].l);epgPump()})})(epgQ.shift())}}
/* pelna tabela programu: takze to, co juz bylo. st = poczatek w czasie serwera, bo tak liczy archiwum */
var epgF={},epgFK=[];
function epgFull(i,first){if(D.demo)return Promise.resolve(Demo.guide(i));var c=epgF[i.id];if(c&&Date.now()-c.ts<36e5)return Promise.resolve(c.l);
 return new Promise(function(ok){var j={i:i,full:1,ok:ok,keep:first};if(first)epgQ.unshift(j);else epgQ.push(j);epgPump()})}
function epgTable(j){return api(acc,'get_simple_data_table','&stream_id='+encodeURIComponent(j.i.id)).then(function(r){var n=Date.now()/1e3,u={},l=r&&r.epg_listings;l=Array.isArray(l)?l:[];return l.map(function(p){return {s:+p.start_timestamp||0,e:+p.stop_timestamp||0,t:un64(p.title),d:un64(p.description).slice(0,300),st:/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(p.start||'')?p.start:'',a:+p.has_archive||0}}).filter(function(p){return p.s&&p.e>p.s&&p.e>n-864e3&&p.s<n+1728e2&&!u[p.s]&&(u[p.s]=1)}).sort(function(a,b){return a.s-b.s})})
 .catch(function(){return []}).then(function(l){if(epgFK.indexOf(j.i.id)<0)epgFK.push(j.i.id);epgF[j.i.id]={ts:Date.now()-(l.length?0:3e6),l:l};if(epgFK.length>60)delete epgF[epgFK.shift()];return l})}
function epgGet(i,n,first,keep){if(D.demo)return Promise.resolve(n>30?Demo.sport(i):Demo.epg(i));var c=epgC[i.id],now=Date.now();
 if(c&&c.n>=n&&(now-c.ts<6e5||now-c.ts<36e5&&c.l.filter(function(p){return p.e>now/1e3}).length>2))return Promise.resolve(c.l);
 return new Promise(function(ok){var j={i:i,n:n,ok:ok,keep:keep};if(first)epgQ.unshift(j);else epgQ.push(j);epgPump()})}
function epgDraw(b,l){var n=Date.now()/1e3,c=l.filter(function(p){return p.e>n}),a=c[0]&&c[0].s<=n?c[0]:null,x=c.slice(a?1:0,a?3:2);
 $('.now',b).innerHTML=a?'<b>'+esc(a.t)+'</b><small>'+hm(a.s)+'–'+hm(a.e)+'</small><span class="bt"><i style="width:'+Math.round((n-a.s)/(a.e-a.s)*100)+'%"></i></span>':'<small>'+(x.length?'':'Brak programu')+'</small>';
 $('.nxt',b).innerHTML=x.map(function(p){return '<span><i>'+hm(p.s)+'</i>'+esc(p.t)+'</span>'}).join('')}
function epgRow(b){var i=idx[b.dataset.k];if(!i)return;epgGet(i,4).then(function(l){if(!document.contains(b))return;epgDraw(b,l);if(!b.dataset.v&&!D.demo||getComputedStyle($('.prv',b)).display==='none')return;epgFull(i).then(function(l){if(document.contains(b))prevDraw(b,i,l)})})}
function prevDraw(b,i,l){var n=Date.now()/1e3,p=l.filter(function(p){return p.e<=n+60}).pop();if(p&&p.e<n-216e2)p=null;$('.prv',b).innerHTML=p?'<small>Wcześniej '+hm(p.s)+(canArc(i,p)?ic('play'):'')+'</small>'+esc(p.t):''}
function chRow(i){return '<div class="chw"><button class="ch f" data-k="'+esc(key(i))+'"><span class="th">'+(i.img?'<img loading="lazy" alt="" src="'+esc(i.img)+'">':fb(i))+'</span><span class="cn">'+esc(i.n)+'</span><span class="prv"></span><span class="now"><small>Pobieram program…</small></span><span class="nxt"></span></button><button class="btn f fvb'+(isFav(key(i))?' on':'')+'" aria-label="Ulubiony kanał" data-fav="'+esc(key(i))+'">'+ic('star')+'</button><button class="btn f gdb" data-gd="'+esc(key(i))+'">Program</button></div>'}
function epgWatch(g){if(!eio)eio=new IntersectionObserver(function(es){es.forEach(function(e){var b=e.target;b.dataset.v=e.isIntersecting?1:'';if(e.isIntersecting){clearTimeout(b.et);b.et=setTimeout(function(){if(b.dataset.v&&document.contains(b))epgRow(b)},250)}})},{root:$('#view'),rootMargin:'200px'});$$('.ch:not([data-w])',g).forEach(function(b){b.dataset.w=1;eio.observe(b)})}
setInterval(function(){if(!P&&tab==='live')$$('.ch[data-v="1"]').forEach(epgRow)},60000);
/* ---------- sport: wydarzenia z programu TV kanalow sportowych ---------- */
var SP={ts:0,ev:[],run:false,n:0,m:0},spf='',spd='';
var DY=[['siatka','Siatkówka',/siatkow|plusliga|tauron liga|volleyball/],['zuzel','Żużel',/zuzel|zuzl|speedway|ekstralig/],['zima','Sporty zimowe',/skoki narc|skokach narc|czterech skoczni|biathlon|narciar|alpejsk|snowboard|lyzwiar|short track|bobslej|saneczk|curling|kombinacja norw/],['kosz','Koszykówka',/koszyk|\bnba\b|euroliga|euroleague|basket/],['reczna','Piłka ręczna',/reczn|handball|superlig/],['hokej','Hokej',/hokej|\bnhl\b/],['tenis','Tenis',/\btenis|\batp\b|\bwta\b|wimbledon|roland garros|australian open|us open|davisa/],['walki','Sporty walki',/\bboks|\bmma\b|\bufc\b|\bksw\b|kickbox|sporty walki|zapasy|judo|\bgala (boks|mma)/],['kolar','Kolarstwo',/kolarst|kolarsk|tour de |giro d|vuelta/],['moto','Motorowe',/formula|\bf1\b|motogp|\bmoto ?[23]\b|\brajd|\bwrc\b|\bdtm\b|nascar|superbike|rallycross|motocross|wyscigi/],['noga','Piłka nożna',/pilka nozna|pilki noznej|futbol|ekstraklas|liga mistrz|ligi mistrz|liga europy|ligi europy|liga konferencji|ligi konferencji|liga narodow|premier league|la ?liga|liga hiszp|liga angiel|liga wlos|liga niem|liga franc|bundeslig|serie a|ligue 1|puchar polski|puchar anglii|puchar krola|puchar niemiec|eredivisie|champions league|europa league|\bmls\b|betclic|i liga|1\. liga|\bfa cup|carabao|championship|superpuchar|mundial|copa |klubowe mistrzostwa/],['inne','Inne',/lekkoatlet|lekka atlet|plywan|golf|snooker|dart|rugby|\bnfl\b|futsal|triathlon|maraton|wioslar|kajak|gimnastyk|badminton|zeglar|mistrzostwa (swiata|europy|polski)|puchar swiata|igrzysk/]];
var NOEV=/magazyn|studio|wiadomosc|skrot|podsumowan|zapowied|serwis|teleshop|zakonczenie prog|przerwa w|retro|histori|kulisy|felieton|highlights|dokument|reportaz|wywiad|flash|news|przeglad|cafe|rozmow|bez cenzury|program inform|telezakupy|replay|classic/;
var LIVE=/na zywo|\blive\b|transmisja|bezposredni/;
function f2(s){s=String(s||'');try{s=s.normalize('NFKC')}catch(e){}return fold(s)}
function dysc(t,d){for(var n=0;n<DY.length;n++)if(DY[n][2].test(t))return DY[n][0];for(n=0;n<DY.length;n++)if(DY[n][2].test(d.slice(0,160)))return DY[n][0];return ''}
/* kanaly sportowe: polskie, jesli sa, a z wersji HD/FHD/4K tego samego kanalu jedna (druga w zapasie) */
function sportCh(){var c={},g={},o=[];D.cats.live.forEach(function(k){c[k[0]]=fold(k[1])});
 var l=D.live.filter(function(i){return !/#{2}|={3}|\*{3}|-{4}/.test(i.n)&&(/sport|eleven|fightklub|motowizja|viaplay/.test(i.f)||/sport/.test(c[i.c]||''))}),p=l.filter(function(i){return /(^|[^a-z])(pl|pol|polska|polskie|poland|polish|polsat|tvp|nsport)([^a-z]|$)/.test((c[i.c]||'')+' '+i.f)});if(p.length>2)l=p;
 function q(i){return /fhd|1080/.test(i.f)?4:/uhd|4k/.test(i.f)?1:/\bhd\b/.test(i.f)?3:/\bsd\b/.test(i.f)?0:2}
 l.forEach(function(i){var b=i.f.replace(/^\s*(pl|pol|polska)\s*[|:\-–]+/,'').replace(/\b(4k|uhd|fhd|hd|sd|hevc|h265|raw|vip|backup|50fps|60fps|1080p?|720p?|pl)\b/g,'').replace(/\+/g,'plus').replace(/[^a-z0-9]/g,'')||i.f;if(!g[b]){g[b]=[];o.push(g[b])}g[b].push(i)});
 o.forEach(function(a){a.sort(function(x,y){return q(y)-q(x)})});return o.slice(0,70)}
function evend(){var d=new Date();d.setHours(24+24+3,0,0,0);return d/1e3}
function evFrom(i,l,m){var now=Date.now()/1e3,z=evend();l.forEach(function(p){if(p.e<=now||p.s>z||p.e-p.s<2400)return;var t=f2(p.t),d=f2(p.d),y=dysc(t,d),lv=LIVE.test(t)||/ʟɪᴠᴇ|ᴸᶦᵛᵉ|ᴸⁱᵛᵉ/i.test(p.t)||/^.{0,60}(na zywo|\blive\b)|transmisja na zywo/.test(d),vs=/\S\s(-|–|vs\.?|v)\s\S/.test(p.t.replace(/^[^:]*:/,''));if(NOEV.test(t)&&!lv)return;if(!y){if(!lv&&!vs)return;y='inne'}
  var n=p.t.replace(/\s*[\(\[]?\s*(na żywo|live|ᴸᶦᵛᵉ|ʟɪᴠᴇ)\s*[\)\]]?\s*[:\-–]?\s*/gi,' ').trim()||p.t,k=f2(n).replace(/[^a-z0-9]/g,'')+'|'+Math.round(p.s/600),e=m[k];
  if(!e)e=m[k]={k:k,t:n,d:p.d,s:p.s,e:p.e,y:y,lv:lv,c:[]};if(lv)e.lv=true;if(e.c.indexOf(i.id)<0)e.c.push(i.id)})}
function sportLoad(){if(SP.run||Date.now()-SP.ts<108e5)return;SP.run=true;var me=D,tok=SP.tok={};
 (D.demo?Promise.resolve(null):SP.ts||SP.no?Promise.resolve(null):idb('readonly',function(s){return s.get('sport')})).then(function(x){if(x&&x.ev&&Date.now()-x.ts<108e5&&x.ev.length){SP.ts=x.ts;SP.ev=x.ev;SP.run=false;return sportDraw()}
  var g=sportCh(),m={},at=0,left=g.length;SP.m=g.length;SP.n=0;if(!left){SP.run=false;SP.ts=Date.now();SP.ev=[];return sportDraw()}
  function put(){SP.ev=Object.keys(m).map(function(k){return m[k]}).sort(function(a,b){return a.s-b.s||a.e-b.e})}
  function next(){if(at>=g.length)return;var a=g[at++];one(a,0)}
  function one(a,v){epgGet(a[v],60,false,true).then(function(l){if(SP.tok!==tok)return;if(D!==me){SP.tok=null;SP.run=false;return}if(!l.length&&a[v+1]&&v<1)return one(a,v+1);evFrom(a[v],l,m);SP.n++;left--;if(!left){put();SP.run=false;SP.ts=Date.now();if(!D.demo&&SP.ev.length)idb('readwrite',function(s){return s.put({ts:SP.ts,ev:SP.ev},'sport')});return sportDraw()}if(SP.n%8===0){put();sportDraw()}else sportProg();next()})}
  next();next()})}
function sportProg(){var e=$('#spp');if(e)e.textContent=SP.run?'Sprawdzam program kanałów sportowych: '+SP.n+' z '+(SP.m||'…'):'Z programu TV Twoich kanałów sportowych'}
/* ikona dyscypliny: w Zimowych, Walkach i Innych dokladniejsza, gdy tytul ja zdradza */
var SI={zima:[['snow',/snowboard/],['sanki',/saneczk|bobslej|skeleton/],['curling',/curling/],['lyzwy',/lyzwiar|short track/]],moto:[['zuzel',/moto ?gp|\bmoto ?[23]\b|superbike|motocross/]],inne:[['nfl',/\bnfl\b/],['rugby',/rugby/],['golf',/golf/],['dart',/\bdart/],['snooker',/snooker|bilard/],['badm',/badminton/],['plyw',/plywan/],['zagle',/zeglar|regat/],['wiosla',/wioslar|kajak/],['noga',/futsal/],['bieg',/lekkoatlet|lekka atlet|maraton|triathlon/]]};
function sik(y,t){var l=SI[y]||[],s=f2(t);for(var n=0;n<l.length;n++)if(l[n][1].test(s)){y=l[n][0];break}return '<i class="si si-'+y+'" aria-hidden="true"></i>'}
function yn(y){return DY.filter(function(d){return d[0]===y})[0][1]}
function chs(e){return e.c.map(function(id){return idx['live:'+id]}).filter(Boolean)}
function evRow(e){var n=Date.now()/1e3,on=e.s<=n,c=chs(e);return '<button class="ev f'+(on?' now':'')+'" data-ev="'+esc(e.k)+'"><span class="et"><b>'+hm(e.s)+'</b><small>'+(on?'do ':'– ')+hm(e.e)+'</small></span>'+sik(e.y,e.t)+'<span class="en"><b>'+esc(e.t)+'</b><small>'+(e.lv?'<em>Na żywo</em>':'')+yn(e.y)+(e.d?' · '+esc(e.d.slice(0,120)):'')+'</small>'+(on?'<span class="bt"><i style="width:'+Math.round((n-e.s)/(e.e-e.s)*100)+'%"></i></span>':'')+'</span><span class="ec">'+(c[0]&&c[0].img?'<img alt="" loading="lazy" src="'+esc(c[0].img)+'">':'')+'<span>'+esc(c[0]?c[0].n:'')+(c.length>1?'<small>+ '+(c.length-1)+' inne</small>':'')+'</span></span><span class="eb">'+(on?ic('play')+'Włącz':remHas(e.k)?ic('bell')+'Ustawione':ic('bell'))+'</span></button>'}
function sportDraw(){if(tab!=='sport'||!D)return;var b=$('#spb');if(!b)return;var v=$('#view'),st=v.scrollTop,a=document.activeElement,fk=a&&b.contains(a)?a.dataset:null,now=Date.now()/1e3,all=SP.ev.filter(function(e){return e.e>now&&chs(e).length}),lv=all.some(function(e){return e.lv}),f=spf||(lv?'live':'all');
 if(f==='live'&&!lv||f==='rem'&&!all.some(function(e){return remHas(e.k)}))f='all';var ys=DY.filter(function(d){return all.some(function(e){return e.y===d[0]})}).map(function(d){return [d[0],d[1]]}),l=all.filter(function(e){return f==='all'||(f==='live'?e.lv:f==='rem'?remHas(e.k):e.y===f)});
 var t0=new Date();t0.setHours(24,0,0,0);t0/=1e3;var A=l.filter(function(e){return e.s<=now}),B=l.filter(function(e){return e.s>now&&e.s<t0}),C=l.filter(function(e){return e.s>=t0});
 function sec(h,x){return x.length?'<h2 class="eh">'+h+'</h2><div class="evs">'+x.slice(0,120).map(evRow).join('')+'</div>':''}
 var c0=$('.chips',b),sl=c0?c0.scrollLeft:0,h=all.length?chips((lv?[['live','Na żywo']]:[]).concat([['all','Wszystko']],all.some(function(e){return remHas(e.k)})?[['rem','Przypomnienia']]:[],ys),f,'spf'):'';
 h+=sec('Teraz na antenie',A)+sec('Dziś',B)+sec('Jutro',C);if(!l.length)h+=SP.run?'':empty('Brak wydarzeń',all.length?'Wybierz inny filtr.':'W programie kanałów sportowych nic nie znalazłem na dziś i jutro.');
 b.innerHTML=h;var c1=$('.chips',b);if(c1)c1.scrollLeft=sl;v.scrollTop=st;sportProg();if(fk&&!L.length&&!P){var s=fk.ev?'[data-ev="'+CSS.escape(fk.ev)+'"]':fk.spf?'.chip.on':'';foc(s&&$(s,b)||$('.f',b))}}
function sportOpen(k){var e=SP.ev.filter(function(x){return x.k===k})[0];if(!e)return;var n=Date.now()/1e3,on=e.s<=n,c=chs(e);if(on&&c.length===1)return play(c[0]);
 var o=layer('dlg sp','<div role="dialog"><p class="sm">'+sik(e.y,e.t)+(e.lv?'<em>Na żywo</em>':'')+yn(e.y)+' · '+(day(e.s)||'dziś ')+hm(e.s)+'–'+hm(e.e)+'</p><h2>'+esc(e.t)+'</h2>'+(e.d?'<p class="ds">'+esc(e.d.slice(0,400))+'</p>':'')+'<h3>'+(on?'Włącz na kanale':'Przypomnij i przełącz na kanał')+'</h3><div class="act">'+c.slice(0,8).map(function(i,x){return '<button class="btn f'+(x?'':' p')+'" data-c="'+esc(i.id)+'">'+ic(on?'play':'bell')+esc(i.n)+'</button>'}).join('')+'</div><div class="act">'+(remHas(e.k)?'<button class="btn f" data-rx>Usuń przypomnienie</button>':'')+'<button class="btn f" data-close>Wróć</button></div></div>');
 $$('[data-c]',o.el).forEach(function(b){b.onclick=function(){var i=idx['live:'+b.dataset.c];closeTop();if(on)play(i);else{remAdd(e,i);sportDraw()}}});var x=$('[data-rx]',o.el);if(x)x.onclick=function(){closeTop();rem=rem.filter(function(r){return r.k!==e.k});ls('rem',rem);toast('Przypomnienie usunięte');sportDraw()};foc($('.btn',o.el))}
/* ---------- przypomnienia ---------- */
var rem=(!PREVIEW&&ls('rem')||[]).filter(function(r){return r.e>Date.now()/1e3}),RM=null;
function remHas(k){return rem.some(function(r){return r.k===k})}
function remAdd(e,i){rem=rem.filter(function(r){return r.k!==e.k});var r={k:e.k,t:e.t,s:e.s,e:e.e,at:e.s,c:i.id,n:i.n};rem.push(r);if(!PREVIEW)ls('rem',rem);toast('Przypomnę '+(day(e.s)||'dziś ')+'o '+hm(e.s)+'. Adi TV musi być wtedy włączona.');if(PREVIEW)setTimeout(function(){if(!RM)remAsk(r,true)},4000)}
function remTick(){if(RM||!D)return;var n=Date.now()/1e3,k=rem.length;rem=rem.filter(function(r){return r.e>n+60});if(rem.length!==k)ls('rem',rem);if(L.some(function(o){return o.el.classList.contains('log')}))return;var r=rem.filter(function(r){return r.at<=n+5}).sort(function(a,b){return b.s-a.s})[0];if(r)remAsk(r)}
function remAsk(r,demo){var i=idx['live:'+r.c]||D.live.filter(function(x){return x.n===r.n})[0],n=Date.now()/1e3,late=n-r.s>180;if(!i){remDrop(r);return toast(r.t+': tego kanału nie ma już na liście')}if(!demo&&P&&P.live&&P.i.id===i.id){remDrop(r);return toast('Zaczyna się: '+r.t)}
 if(P&&P.i===i){remDrop(r);return toast('Zaczyna się: '+r.t)}
 var e=document.createElement('div');e.id='rem';e.innerHTML='<div role="alertdialog"><p class="sm">'+(demo?'Podgląd przypomnienia':late?'Trwa od '+hm(r.s):'Zaczyna się o '+hm(r.s))+'</p><h2>'+esc(r.t)+'</h2><p>Przełączyć na '+esc(i.n)+'?</p><div class="act"><button class="btn p f" data-r="go">'+ic('play')+'Przełącz</button><button class="btn f" data-r="later">Za 5 minut</button><button class="btn f" data-r="no">Nie teraz</button></div></div>';
 RM={el:e,r:r,i:i,b:document.activeElement,t:setTimeout(function(){remEnd('no')},120000)};document.body.appendChild(e);foc($('.btn',e))}
function remDrop(r){rem=rem.filter(function(x){return x!==r});if(!PREVIEW)ls('rem',rem)}
function remEnd(a){var m=RM;if(!m)return;RM=null;clearTimeout(m.t);m.el.remove();if(a==='later'){m.r.at=Date.now()/1e3+300;if(!PREVIEW)ls('rem',rem)}else remDrop(m.r);
 if(a==='go'){closePanel(true);while(L.length)closeTop();play(m.i);return}
 if(m.b&&document.contains(m.b))foc(m.b);if(tab==='sport')sportDraw()}
setInterval(remTick,10000);setInterval(function(){if(tab==='sport'&&!P&&!L.length&&!RM){sportLoad();sportDraw()}},60000);
/* ---------- zwiastuny ---------- */
var TRP='https://adi7804.github.io/aditv/zwiastun.html';
function ytId(s){s=String(s||'').trim();var m=s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/)||s.match(/^([\w-]{11})$/);return m?m[1]:''}
function nice(n){return String(n).replace(/\[[^\]]*\]|\([^)]*\)/g,' ').replace(/^\s*[A-Z0-9+]{2,5}([\s\-]+[A-Z0-9+]{2,3})?\s*(\||:|\s[-–]\s|[-–]\s)\s*/,'').replace(/(\s+(4k|uhd|fhd|hd|hevc|multi|lektor|napisy|dubbing|pl))+\s*$/i,'').replace(/[-–\s]\s*(19|20)\d\d\s*$/,'').split(/\s[\/|]\s/)[0].trim()}
/* najpierw zwiastun z serwera, potem z TMDB (gdy jest klucz) */
function trailer(i,n){var id=ytId(n&&n.youtube_trailer)||i.yt;if(id)return Promise.resolve(id);var k=ls('tmdb'),t=i.t==='vod'?'movie':'tv';if(!k||PREVIEW)return Promise.resolve('');
 return tmId(i,n).then(function(id){return id?tmdb(t+'/'+id+'/videos?language=pl-PL&include_video_language=pl,en',k):{results:[]}}).then(function(r){var l=(r.results||[]).filter(function(v){return v.site==='YouTube'&&/^(Trailer|Teaser)$/.test(v.type)&&ytId(v.key)});function sc(v){return (v.type==='Trailer'?4:0)+(v.iso_639_1==='pl'?2:0)+(v.official?1:0)}l.sort(function(a,b){return sc(b)-sc(a)});return l[0]?l[0].key:''}).catch(function(){return ''})}
function trailerBtn(o,i,n){if(o.trb)return;o.trb=1;trailer(i,n).then(function(id){var a=$('.act',o.el);if(!id||!a||!document.contains(a))return;var b=document.createElement('button');b.className='btn f';b.innerHTML=ic('play')+'Zwiastun';b.onclick=function(){showTrailer(id,i)};a.appendChild(b)})}
function showTrailer(id,i){var demo=id==='demo',o=layer('tr','<div class="th2"><button class="btn p f" data-tp>'+ic('pause')+'Pauza</button><button class="btn f" data-close>'+ic('back')+'Wróć</button><h2>'+esc(title(i))+'</h2></div><div class="tv">'+(demo?'<p>Tryb demo: tu na telewizorze zagra zwiastun</p>':'<p>Wczytuję zwiastun…</p><iframe tabindex="-1" allow="autoplay; encrypted-media; fullscreen" src="'+TRP+'?v='+id+'"></iframe>')+'</div>'),f=$('iframe',o.el),b=$('[data-tp]',o.el),ok=false,on=true;
 function say(m){var p=$('.tv p',o.el);if(p)p.textContent=m;if(f)f.style.visibility='hidden'}
 function got(e){if(!f||e.source!==f.contentWindow||e.origin!=='https://adi7804.github.io'||!e.data||e.data.aditv!==1)return;var s=e.data.s;ok=true;if(s==='end'&&L[L.length-1]===o)closeTop();else if(s==='err')say('Tego zwiastuna nie można tu odtworzyć.');else if(s==='play'||s==='pause'){on=s==='play';b.innerHTML=ic(on?'pause':'play')+(on?'Pauza':'Odtwórz')}}
 function blur(){setTimeout(function(){if(L[L.length-1]===o){window.focus();foc(b)}},300)}
 window.addEventListener('message',got);window.addEventListener('blur',blur);o.end=function(){clearTimeout(tm);window.removeEventListener('message',got);window.removeEventListener('blur',blur)};
 var tm=demo?0:setTimeout(function(){if(!ok)say('Zwiastun się nie wczytał. Sprawdź internet.')},20000);
 b.onclick=function(){if(f)f.contentWindow.postMessage({aditv:1,c:on?'pause':'play'},'https://adi7804.github.io')};foc(b)}
/* ---------- ostatnio ogladane kanaly ---------- */
var rch=ls('rch')||[];
function rchAdd(i){rch=[i.id].concat(rch.filter(function(x){return x!==i.id})).slice(0,20);if(!PREVIEW)ls('rch',rch)}
function rchList(){return rch.filter(function(x){return rep['live:'+x]}).map(function(x){return idx['live:'+x]})}
/* kanal, na ktory wraca przycisk: ostatni inny niz obecny */
function lastCh(){return rchList().filter(function(i){return !P||P.i!==i})[0]}
function goLast(){var l=lastCh();if(!l)return toast('Nie ma jeszcze poprzedniego kanału');if(P&&P.live)rchAdd(P.i);play(l)}
/* zapamietujemy dopiero po 8 s, zeby przeskakiwanie nie zasmiecalo listy */
function rchWatch(me){setTimeout(function(){if(P===me)rchAdd(me.i)},8000)}
/* ---------- obejrzane ----------
   seen: 'vod:ID' i 'ep:ID' -> czas; sn: serial -> [obejrzane, wszystkie] do paska na okladce */
var seen=ls('seen')||{},sn=ls('sn')||{},DONE=.93;
function seenSet(k,on){if(on)seen[k]=Date.now();else delete seen[k];var a=Object.keys(seen);if(a.length>6000)a.sort(function(x,y){return seen[x]-seen[y]}).slice(0,1000).forEach(function(x){delete seen[x]});if(!PREVIEW)ls('seen',seen)}
function snSet(i,ids){sn[key(i)]=[ids.filter(function(x){return seen['ep:'+x]}).length,ids.length];if(!sn[key(i)][0])delete sn[key(i)];if(!PREVIEW)ls('sn',sn)}
function isSeen(i){return i.t==='vod'?vers(key(i)).some(function(v){return seen[key(v)]}):vers(key(i)).some(function(v){var n=sn[key(v)];return n&&n[0]>=n[1]})}
/* ptaszek albo pasek postepu na okladke */
function progH(i){if(i.t==='live')return '';if(isSeen(i))return '<span class="ok" aria-label="Obejrzane">'+ic('ok')+'</span>';var p=0;vers(key(i)).forEach(function(v){var k=key(v),n=sn[k];if(i.t==='vod')p=Math.max(p,pos[k]&&cont[k]&&cont[k].p||0);else if(n)p=Math.max(p,Math.round(n[0]/n[1]*100))});return p?'<span class="pb"><i style="width:'+p+'%"></i></span>':''}
function progDraw(i){$$('.card[data-k]:not(.cw)').forEach(function(c){var x=idx[c.dataset.k];if(!x||rep[key(x)]!==rep[key(i)])return;$$('.ok,.pb',c).forEach(function(e){e.remove()});$('.th',c).insertAdjacentHTML('beforeend',progH(x))})}
function secs(d){var m=String(d||'').match(/^(?:(\d+):)?(\d+):(\d+)$/);return m?(+m[1]||0)*3600+ +m[2]*60+ +m[3]:(m=String(d||'').match(/^(\d+)\s*min/))?m[1]*60:0}
/* co teraz ogladac w serialu: zaczety odcinek albo pierwszy po ostatnio obejrzanym */
function epNext(i,all){var c=cont[key(i)],n=-1,last=0;if(c&&c.id)all.forEach(function(e,x){if(String(e.id)===String(c.id)&&!seen['ep:'+e.id])n=x});if(n>=0)return n;all.forEach(function(e,x){var s=seen['ep:'+e.id];if(s&&s>=last){last=s;n=x}});for(var x=n+1;x<all.length;x++)if(!seen['ep:'+all[x].id])return x;return n<0?0:-1}
/* ---------- filmy z aktorem ---------- */
function libFind(o,m){var f=o.t[m.id];if(f)return f;var y=+String(m.release_date||m.first_air_date||'').slice(0,4);names(m.title||m.name||'').concat(names(m.original_title||m.original_name||'')).some(function(w){f=(o.n.hasOwnProperty(w)?o.n[w]:[]).filter(function(x){return x.y&&y&&Math.abs(x.y-y)<=1})[0];return !!f});return f}
function whoOpen(n,id,img){var k=ls('tmdb');if(!k&&!PREVIEW&&!D.demo)return toast('Do tego potrzebny jest klucz TMDB: Ustawienia, Włącz Top 10');var o=layer('who','<button class="ic f x" data-close>'+ic('back')+'Wróć</button><div class="wh"><span class="fc">'+face(n,img)+'</span><div><h1>'+esc(n)+'</h1><p class="sub">Szukam w Twojej bibliotece…</p></div></div><div class="wl"></div>');foc($('.x',o.el));
 function show(l,m){if(!document.contains(o.el))return;$('.sub',o.el).textContent=m||(l.length?'W Twojej bibliotece: '+l.length:'Nie masz innych tytułów z tą osobą.');function g(h,t){var a=l.filter(function(i){return i.t===t});return a.length?'<h2 class="eh">'+h+'</h2><div class="grid">'+a.map(card).join('')+'</div>':''}$('.wl',o.el).innerHTML=g('Filmy','vod')+g('Seriale','series');if(L[L.length-1]===o)foc($('.wl .card',o.el)||$('.x',o.el))}
 if(PREVIEW||D.demo)return show(D.vod.filter(function(i){return (+i.id+n.length)%3===0&&i.img}).concat(D.series.filter(function(i){return (+i.id+n.length)%4===0})));
 (id?Promise.resolve({id:id}):tmdb('search/person?language=pl-PL&query='+encodeURIComponent(n),k).then(function(r){var w=fold(n),l=r.results||[],p=l.filter(function(x){return fold(x.name)===w})[0]||l[0];if(p&&p.profile_path&&!img)$('.fc',o.el).innerHTML=face(n,IMG+p.profile_path);return p})).then(function(p){if(!p)return show([]);return Promise.all([tmdb('person/'+p.id+'/combined_credits?language=pl-PL',k),simIndex('vod'),simIndex('series')]).then(function(a){var u={},l=[];(a[0].cast||[]).filter(function(m){return !/^(self|himself|herself)/i.test(m.character||'')}).sort(function(x,y){return (y.vote_count||0)-(x.vote_count||0)}).forEach(function(m){var f=libFind(m.media_type==='tv'?a[2]:a[1],m);if(f&&!u[key(f)]){u[key(f)]=1;l.push(f)}});show(l)})}).catch(function(e){show([],e.message||'Nie udało się pobrać listy.')})}
/* ---------- podobne tytuly ---------- */
var simI={};
function tmId(i,n,find){var k=ls('tmdb'),t=i.t==='vod'?'movie':'tv',tm=i.tm||(n&&+(n.tmdb_id||n.tmdb)>0?String(n.tmdb_id||n.tmdb):'');if(tm&&!find)return Promise.resolve(tm);if(i.tmx)return i.tmx;
 /* serial na serwerze bywa z dopiskiem sezonu i z rokiem ostatniego sezonu, dlatego rok tylko rozstrzyga remis */
 var tv=t==='tv',q=tv?i.n.replace(/[\s\-–(\[]*\b(s\d{1,2}(\s*[-–]\s*s?\d{1,2})?|sezon(y)?\s*\d+(\s*[-–]\s*\d+)?|season\s*\d+)\b[)\]]*/ig,' ').trim()||i.n:i.n;
 return i.tmx=tmdb('search/'+t+'?language=pl-PL&query='+encodeURIComponent(nice(q)),k).then(function(r){var w=names(q),h=(r.results||[]).map(function(o){var y=+String(o.release_date||o.first_air_date||'').slice(0,4);return {o:o,d:i.y&&y?Math.abs(y-i.y):0}}).filter(function(x){var o=x.o,c=names(o.title||o.name||'').concat(names(o.original_title||o.original_name||''));return (tv||x.d<=1)&&c.some(function(x){return w.indexOf(x)>=0})}).sort(function(a,b){return a.d-b.d})[0];return h?String(h.o.id):''}).catch(function(e){i.tmx=null;throw e})}
/* spis tytulow budujemy raz, w kawalkach, zeby telewizor nie przyciął */
function simIndex(t){var c=simI[t];if(c&&c.d===D)return c.p;c=simI[t]={d:D};var L0=D[t],o={n:{},t:{}},at=0;
 return c.p=new Promise(function(ok){(function go(){var z=Math.min(at+1500,L0.length);for(;at<z;at++){var i=L0[at];vers(key(i)).forEach(function(v){if(v.tm)o.t[v.tm]=i;names(v.n).forEach(function(w){if(!o.n.hasOwnProperty(w))o.n[w]=[];if(o.n[w].indexOf(i)<0)o.n[w].push(i)})})}if(at<L0.length)setTimeout(go,15);else ok(o)})()})}
function simTmdb(i,n){var k=ls('tmdb');if(!k||PREVIEW||D.demo)return Promise.resolve([]);var t=i.t==='vod'?'movie':'tv';
 return tmId(i,n).then(function(id){if(!id)return [];return Promise.all([1,2].map(function(p){return tmdb(t+'/'+id+'/recommendations?language=pl-PL&page='+p,k)})).then(function(a){return simIndex(i.t).then(function(o){var u={},me=rep[key(i)],l=[];a.forEach(function(r){(r.results||[]).forEach(function(m){var f=libFind(o,m);
  if(f&&key(f)!==me&&!u[key(f)]){u[key(f)]=1;l.push(f)}})});return l})})}).catch(function(){return []})}
/* bez klucza albo gdy TMDB zna za malo: ta sama kategoria, podobny rok, dobra ocena */
function simCat(i){var cs={},me=rep[key(i)];vers(key(i)).forEach(function(v){cs[v.c]=1});function r(x){return parseFloat(rate(x).replace(',','.'))||5}function sc(x){return r(x)-(x.y&&i.y?Math.min(6,Math.abs(x.y-i.y)*.25):3)}return D[i.t].filter(function(x){return key(x)!==me&&inCat(x,function(c){return cs[c]})}).map(function(x){return {x:x,s:sc(x)}}).sort(function(a,b){return b.s-a.s}).slice(0,20).map(function(o){return o.x})}
function simShow(o,i,n){if(o.sim)return;o.sim=1;simTmdb(i,n).then(function(l){var b=$('.sim',o.el);if(!b||!document.contains(b))return;var h='Może Ci się spodobać';if(l.length<4){h='Z tej samej kategorii';l=simCat(i)}b.innerHTML=rowH(h,l.slice(0,20))})}
/* ---------- dzwiek i napisy na stronie filmu ----------
   Liste czytamy z naglowka pliku, zanim cokolwiek gra. Przy jednym polaczeniu na koncie dopiero na prosbe, zeby nie przerwac innego urzadzenia.
   want: wybor dla danego tytulu {a:{n,l},s:{n,l}|0}; jezyk zapamietujemy tez ogolnie (alang, slang) */
var want={};
function hdrView(h){function m(l,s){var o=l.map(function(t,x){var pic=/PGS|VOBSUB|DVBSUB/i.test(t.c),c=(t.c||'').replace(/^[AS]_/,'').replace(/^(TEXT|HDMV)\//,'').split('/')[0],ch=t.ch>=8?'7.1':t.ch>=6?'5.1':t.ch===2?'stereo':'';return {x:x,l:t.l,pic:pic,d:s?[t.f||/forced|wymusz/i.test(t.n)?'wymuszone':'',/sdh|\bcc\b/i.test(t.n)?'SDH':''].filter(Boolean).join(' · '):[ch,c].filter(Boolean).join(' ')}}).filter(function(t){return !t.pic});nameTracks(o);return o}return {a:m(h.a,0),s:m(h.s,1)}}
function trkBox(o,i,ep){var box=$('.tk',o.el),k=key(i),u=D.demo?'':url(i,ep,'ts'),st='idle',v=null;if(!box)return;o.tk=draw;
 function chip(at,x,on,n,d){return '<button class="chip f'+(on?' on':'')+'" data-'+at+'="'+x+'">'+esc(n)+(d?'<small>'+esc(d)+'</small>':'')+'</button>'}
 function row(h,c){return '<div class="tr1"><b>'+h+'</b><div class="tl">'+c+'</div></div>'}
 function draw(){var w=want[k]||{},al=ls('alang'),sl=ls('slang'),f=document.activeElement,fk=f&&box.contains(f)?[].indexOf.call($$('.f',box),f):-1,h;
  if(v){var a=w.a?w.a.n:(v.a.filter(function(t){return lsame(t.l,al)})[0]||v.a[0]||{}).x,s=w.s===0?-1:w.s?w.s.n:(v.s.filter(function(t){return lsame(t.l,sl)&&!/wymusz/.test(t.d)})[0]||{x:-1}).x;
   h=(v.a.length?row('Dźwięk',v.a.map(function(t){return chip('ta',t.x,t.x===a,t.n,t.d)}).join('')):'')+row('Napisy',chip('ts',-1,s<0,'Wyłączone')+v.s.map(function(t){return chip('ts',t.x,t.x===s,t.n,t.d)}).join('')+(v.s.length?'':'<span>Ten plik nie ma napisów, które pokaże telewizor.</span>'))}
  else{var A=lcode(al||'')?lname(lcode(al)):'',S=lcode(sl||'')?lname(lcode(sl)):'';function p(at,c,cur,d){return ['pol','eng'].map(function(l){return chip(at,l,cur===LG[l],LG[l])}).join('')+(cur&&cur!=='Polski'&&cur!=='Angielski'?chip(at,'cur',true,cur):'')}
   h=row('Dźwięk',chip('pa','',!A,'Domyślny')+p('pa',0,A))+row('Napisy',chip('ps','',!S,'Wyłączone')+p('ps',0,S))+'<p>'+(st==='load'?'Sprawdzam, co jest w pliku…':st==='no'?'Włączę wybrany język, jeśli jest w pliku.':'Włączę wybrany język, jeśli jest w pliku. <button class="chip f" data-chk>Sprawdź, co jest w pliku</button>')+'</p>'}
  box.innerHTML=h;if(fk>=0)foc($$('.f',box)[fk]||$('.f',box))}
 function load(){st='load';draw();probe(u,9000).then(function(h){if(!document.contains(box))return;if(h)v=hdrView(h);st='no';draw()})}
 box.onclick=function(e){var b=e.target.closest('button');if(!b)return;var d=b.dataset,w=want[k]=want[k]||{};if('chk' in d)return load();
  if(d.ta!=null){var t=trk(v.a,+d.ta);w.a={n:t.x,l:t.l,e:ep&&ep.id};if(t.l)ls('alang',t.l)}else if(d.ts!=null){var t=trk(v.s,+d.ts);w.s=t?{n:t.x,l:t.l,e:ep&&ep.id}:0;ls('slang',t&&t.l||null)}
  else if(d.pa!=null&&d.pa!=='cur'){ls('alang',d.pa||null);delete w.a}else if(d.ps!=null&&d.ps!=='cur'){ls('slang',d.ps||null);delete w.s}draw()};
 if(D.demo){v=Demo.hdr();return draw()}
 if(hdC[u]){v=hdrView(hdC[u]);return draw()}
 draw();if(+D.con>1)setTimeout(function(){if(document.contains(box)&&!P&&L[L.length-1]===o&&!v&&st==='idle')load()},700)}
/* wybor ze strony filmu: ta sama pozycja w pliku, a gdy telewizor pominal czesc sciezek, ten sam jezyk */
function wantTrk(me,z){var w=(want[key(me.i)]||{})[z],l=me.tr[z],h=me.hdr&&me.hdr[z];if(!w)return w;if(me.ep&&w.e!==me.ep.id)h=null;var x=w.n;if(h&&h.length!==l.length){var c=h.filter(function(t){return /^[AS]_TEXT/i.test(t.c)});x=c.length===l.length?c.indexOf(h[w.n]):-1}else if(!h)x=-1;return l[x]||l.filter(function(t){return lsame(t.l,w.l)})[0]}
/* ---------- obsada ze zdjeciami (TMDB) ---------- */
var IMG='https://image.tmdb.org/t/p/w185';
function face(n,p){return p?'<img alt="" loading="lazy" src="'+esc(p)+'">':'<span>'+esc(n.split(/\s+/).map(function(w){return w.charAt(0)}).slice(0,2).join('').toUpperCase())+'</span>'}
function castRow(o,l){var b=$('.cst',o.el);if(!b||!l.length)return;var a=document.activeElement,x=a&&b.contains(a)?$$('.ac',b).indexOf(a):-1;b.innerHTML='<section><h2>Obsada</h2><div class="row">'+l.map(function(p){return '<button class="ac f" data-who="'+esc(p.n)+'" data-wid="'+esc(p.id||'')+'" data-img="'+esc(p.p||'')+'"><span class="fc">'+face(p.n,p.p)+'</span><b>'+esc(p.n)+'</b>'+(p.r?'<small>'+esc(p.r)+'</small>':'')+'</button>'}).join('')+'</div></section>';if(x>=0)foc($$('.ac',b)[x])}
function castLoad(o,i,n){if(o.cs)return;var s=String(n&&(n.cast||n.actors)||'').split(/\s*[,;|]\s*/).filter(function(x){return x&&x.length<40}).slice(0,15).map(function(x){return {n:x}});if(!n&&!D.demo)return;o.cs=1;castRow(o,s);if(!ls('tmdb')||PREVIEW||D.demo)return;
 function get(id){return id?tmdb((i.t==='vod'?'movie/'+id+'/credits':'tv/'+id+'/aggregate_credits')+'?language=pl-PL',ls('tmdb')).then(function(r){return r.cast||[]}):[]}
 tmId(i,n).then(get).catch(function(){return []}).then(function(l){return l.length?l:tmId(i,n,true).then(get)}).then(function(l){castRow(o,l.slice(0,20).map(function(p){return {n:p.name,id:p.id,p:p.profile_path?IMG+p.profile_path:'',r:p.character||p.roles&&p.roles[0]&&p.roles[0].character||''}}))}).catch(function(){})}
/* ---------- odtwarzacz ---------- */
var P=null;
function url(i,ep,ext){var a=acc,b='/'+encodeURIComponent(a.user)+'/'+encodeURIComponent(a.pass)+'/';return i.t==='live'?a.url+'/live'+b+i.id+'.'+ext:i.t==='vod'?a.url+'/movie'+b+i.id+'.'+i.x:a.url+'/series'+b+ep.id+'.'+ep.x}
function pbtn(p,h,cls){return '<button class="btn f'+(cls||'')+'" data-p="'+p+'">'+h+'</button>'}
function play(i,S,at,arc){if(probe.ab)probe.ab();var prev=P?P.prev:document.activeElement;stop(true);
 var ep=S&&S.l[S.n],live=i.t==='live'&&!arc;P={arc:arc||null,i:i,S:S,ep:ep,live:live,at:at||0,t:0,d:0,on:true,prev:prev,pk:live||arc?null:ep?'ep:'+ep.id:key(i),ext:'ts',id:Math.random(),tr:{a:[],s:[]},au:-1,su:-1};var me=P;if(arc){me.hdr=null;me.d=arc.e-arc.s}
 $('#player').innerHTML=(D.demo?'<div id="fake"></div>':TV?'<object id="av" type="application/avplayer"></object>':'<video id="vid" playsinline></video>')+'<div id="pl"><div id="msg">Wczytuję…</div><button class="ic f x" data-p="close">'+ic('back')+'Wróć</button><div class="g"><h2></h2><p class="epg"></p><p class="res"></p>'+(live?'<div class="bar lv"><span class="bt"><i></i></span></div>':'<div class="bar f" tabindex="0" role="slider" aria-label="Przewijanie"><span class="bt"><i></i></span><b class="skb" hidden></b></div><div class="tm"><span>0:00</span><span></span></div>')+'<div class="act">'+pbtn('toggle','',' p')+(live?(lastCh()?pbtn('last',ic('back')+'<span class="lc">'+esc(lastCh().n)+'</span>'):'')+pbtn('prev',ic('up')+'Kanał')+pbtn('next',ic('dn')+'Kanał')+(i.ar>0?pbtn('start','Od początku'):'')+pbtn('guide','Program'):arc?pbtn('rw',ic('rw')+'1 min')+pbtn('ff','1 min'+ic('ff'))+pbtn('live','Na żywo')+pbtn('guide','Program'):pbtn('rw',ic('rw')+'10 s')+pbtn('ff','30 s'+ic('ff'))+(S&&S.n<S.l.length-1?pbtn('next','Następny odcinek'):''))+pbtn('tracks','Dźwięk i napisy')+pbtn('sleep',slpTxt())+(ep?pbtn('intro','Czołówka'):'')+'<button class="btn f'+(isFav(key(i))?' on':'')+'" data-fav="'+esc(key(i))+'">'+ic('star')+'Ulubione</button></div></div></div><div id="sub"></div><button id="skip" class="btn p" hidden>'+ic('ff')+'Pomiń czołówkę</button>';subLook();
 $('#pl h2').textContent=title(i);if(ep)$('#pl .epg').textContent=ep.t;if(arc)$('#pl .epg').textContent='Z archiwum: '+dn(arc.s).toLowerCase()+' '+hm(arc.s)+'–'+hm(arc.e)+' '+arc.t;if(arc)tick();
 $$('#layers .layer').forEach(function(l){l.classList.add('under')});document.body.classList.add('play');btn();pfoc();osd();dragBar();
 if(live){epgLive(me);rchWatch(me)}
 if(D.demo){var bg=i.b||Demo.art(4,1);if(bg)$('#fake').style.backgroundImage=cssUrl(bg);P.d=live?0:arc?arc.e-arc.s:5400;P.t=P.at;$('#msg').textContent='Tryb demo: tu będzie leciał obraz';setTimeout(function(){if(P===me&&$('#msg'))$('#msg').hidden=true},2500);P.iv=setInterval(function(){if(P&&P.on&&!P.sk){P.t++;tick()}},1000);tick();
  P.tr=Demo.tracks();P.au=1;P.res=live||arc?[1920,1080,'H264']:[3840,1600,'HEVC'];showRes();return}
 if(TV)startAV(me);else startV(me)}
function pfoc(){foc($('#pl .bar.f')||$('[data-p=toggle]'))}
function msg(m){var e=$('#msg');if(e){e.hidden=!m;e.textContent=m||''}}
function fail(me){if(P!==me)return;if(me.live&&me.ext==='ts'){me.ext='m3u8';return TV?startAV(me):startV(me)}if(me.arc){if(me.ok){if(me.rt){msg('Połączenie z archiwum przerwane. Spróbuj ponownie za chwilę.');return osd()}me.rt=1;me.off=Math.floor(me.t/60);me.t0=null;msg('Wczytuję…');return setTimeout(function(){if(P===me)TV?startAV(me):startV(me)},1500)}if((me.tryn=(me.tryn||0)+1)>2){msg('Serwer nie udostępnia tego programu. Może wypadł już z archiwum.');return osd()}return TV?startAV(me):startV(me)}if(me.pre){me.pre=0;ls('hdr',0);msg('Wczytuję…');setTimeout(function(){if(P===me)startAV(me)},2500);return}msg('Nie da się teraz odtworzyć tej pozycji. '+(me.live?'Spróbuj innego kanału.':'Spróbuj ponownie za chwilę.'));osd()}
function startAV(me){var A=webapis.avplay;try{A.close()}catch(e){}
 if(!me.live){var hu=url(me.i,me.ep,me.ext);if(me.hdr===undefined&&hdC[hu])me.hdr=hdC[hu]}
 /* konto z jednym polaczeniem: naglowek czytamy przed startem, po zerwaniu tego polaczenia */
 if(!me.live&&me.hdr===undefined&&ls('hdr')===1&&!(+D.con>1)){me.hdr=null;probe(url(me.i,me.ep,me.ext),3500).then(function(h){me.hdr=h;me.pre=1;setTimeout(function(){if(P===me)startAV(me)},400)});return}
 try{A.open(src(me));
  A.setListener({onbufferingstart:function(){if(P===me)msg('Wczytuję…')},onbufferingcomplete:function(){if(P===me)msg('')},oncurrentplaytime:function(t){if(P===me&&!me.live&&!me.sk&&!me.sw){t/=1000;if(me.arc){if(me.t0==null)me.t0=t;t+=(me.off||0)*60-me.t0}me.t=t;tick()}},onstreamcompleted:function(){if(P===me)ended()},onerror:function(){fail(me)},onevent:function(){},onsubtitlechange:function(d,t,ty){if(P===me)subtitle(d,t,ty)},ondrmevent:function(){}});
  rect();A.prepareAsync(function(){if(P!==me)return;msg('');if(me.arc){me.ok=1;if(me.tryn){arcV=(arcV+me.tryn)%3;me.tryn=0;ls('arcv',arcV)}}else if(!me.live){try{me.d=A.getDuration()/1000}catch(e){}}
   function go(){if(P!==me)return;try{A.play()}catch(e){return fail(me)}setTimeout(function(){readTracks(me,0)},700)}
   if(me.at>0)A.seekTo(Math.floor(me.at*1000),go,go);else go()},function(){fail(me)})}catch(e){fail(me)}}
/* ---------- obraz: proporcje i rozdzielczosc ---------- */
/* zawsze caly kadr, w oryginalnych proporcjach: Adi nie chce ucinania ani rozciagania */
function rect(){if(!TV)return;var A=webapis.avplay,k=1920/document.documentElement.clientWidth;try{A.setDisplayRect(0,0,1920,Math.round(innerHeight*k))}catch(e){}try{A.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX')}catch(e){}}
function resName(w,h){return w>=3200||h>=1800?'4K':w>=2300||h>=1300?'2K':w>=1700||h>=1000?'Full HD':w>=1200||h>=700?'HD':'SD'}
function resText(r){return r&&r[0]?resName(r[0],r[1])+' · '+r[0]+'×'+r[1]+(r[2]?' · '+r[2]:''):''}
function codec(c){c=String(c||'').toUpperCase();return /HEVC|H265|HVC1|HEV1/.test(c)?'HEVC':/H264|AVC/.test(c)?'H.264':/AV01|AV1/.test(c)?'AV1':c.slice(0,8)}
function bars(r){var a=r&&r[1]?r[0]/r[1]:0;return a>1.85?'Film szerszy niż ekran ('+a.toFixed(2).replace('.',',')+':1), stąd pasy na górze i dole':''}
function showRes(){var e=$('#pl .res');if(e&&P&&P.res){var b=P.live?'':bars(P.res);e.innerHTML='<b class="q">'+resName(P.res[0],P.res[1])+'</b>'+esc(resText(P.res).replace(/^[^·]+· /,'')+(b?' · '+b:''))}}
/* ---------- sciezki dzwieku i napisy ---------- */
/* ---------- jezyki sciezek ----------
   Gdy telewizor nie podaje jezyka, czytamy go z naglowka pliku MKV, a na koncu rozpoznajemy po tresci napisow. */
var LG={};('pl pol Polski|en eng Angielski|de ger deu Niemiecki|fr fre fra Francuski|es spa Hiszpański|it ita Włoski|ru rus Rosyjski|uk ukr Ukraiński|cs cze ces Czeski|sk slo slk Słowacki|ja jpn Japoński|ko kor Koreański|zh chi zho Chiński|tr tur Turecki|pt por Portugalski|nl dut nld Niderlandzki|sv swe Szwedzki|no nor nob nb Norweski|da dan Duński|fi fin Fiński|hu hun Węgierski|ro rum ron Rumuński|bg bul Bułgarski|el gre ell Grecki|hr hrv Chorwacki|sr srp Serbski|sl slv Słoweński|lt lit Litewski|lv lav Łotewski|et est Estoński|ar ara Arabski|he heb iw Hebrajski|hi hin Hindi|th tha Tajski|vi vie Wietnamski|id ind Indonezyjski|ms may msa Malajski|is ice isl Islandzki|ca cat Kataloński|eu baq eus Baskijski|gl glg Galicyjski|fa per fas Perski|ta tam Tamilski|te tel Telugu|fil tgl Filipiński').split('|').forEach(function(r){r=r.split(' ');var n=r.pop();r.forEach(function(c){LG[c]=n})});
/* extra_info bywa niepoprawnym JSON-em, dlatego czytamy pola wyrazeniem */
function xi(s,k){if(s&&typeof s==='object')return s[k]==null?'':String(s[k]);var m=String(s||'').match(new RegExp('"?\\b'+k+'"?\\s*:\\s*"?\\s*([^",}]*)','i'));return m?m[1].trim():''}
function lcode(c){c=String(c||'').toLowerCase().replace(/[^a-z\-_]/g,'');if(LG[c])return c;var h=c.split(/[-_]/)[0];return LG[h]?h:/^(|und|unk|unknown|notset|none|null|mis|mul|zxx|qaa)$/.test(h)?'':h}
function lname(c){return LG[c]||c.toUpperCase()}
function lsame(a,b){return !!a&&!!b&&lname(a)===lname(b)}
/* nazwa wpisana w pliku, np. "Polish Forced", tez zdradza jezyk */
var LN=[['pl',/pol(ish|ski|skie)|lektor/i],['en',/engl|angiel/i],['de',/german|deutsch|niemiec/i],['fr',/french|fran[cç]/i],['es',/spanish|espa|hiszp/i],['it',/ital|włos/i],['ru',/russ|rosyj|русск/i],['uk',/ukrai|укра/i],['cs',/czech|czesk|češt/i]];
function lguess(n){for(var x=0;x<LN.length;x++)if(LN[x][1].test(n||''))return LN[x][0];return ''}
/* ostateczne nazwy: bez jezyka zostaje "Nieznany jezyk", powtorzone dostaja numer */
function nameTracks(l){var c={},k={};l.forEach(function(t){t.n=t.l?lname(t.l):'Nieznany język';c[t.n]=(c[t.n]||0)+1});l.forEach(function(t){if(c[t.n]>1&&!t.t){k[t.n]=(k[t.n]||0)+1;t.n+=' '+k[t.n]}})}
function ebml(b,at,end,fn){while(at<end){var f=b[at],n=1,m=128;if(!f)return at;while(!(f&m)){n++;m>>=1}if(n>4||at+n>=end)return at;var id=0,x;for(x=0;x<n;x++)id=id*256+b[at+x];var p=at+n;f=b[p];n=1;m=128;if(!f)return at;while(!(f&m)){n++;m>>=1}if(p+n>end)return at;var sz=f&(m-1),un=sz===m-1;for(x=1;x<n;x++){sz=sz*256+b[p+x];if(b[p+x]!==255)un=false}p+=n;if(un)sz=Infinity;var r=fn(id,p,sz);if(r===false)return at;at=r===true?p:p+sz}return at}
function txt(b,p,n){var s='';for(var x=0;x<n&&b[p+x];x++)s+=String.fromCharCode(b[p+x]);try{return decodeURIComponent(escape(s))}catch(e){return s}}
/* oddaje null, gdy trzeba doczytac wiecej; {a,s} po znalezieniu listy sciezek; false, gdy to nie MKV */
function mkvTracks(b,len){if(len<4)return null;if(b[0]!==0x1A||b[1]!==0x45||b[2]!==0xDF||b[3]!==0xA3)return false;var out=null;
 ebml(b,0,len,function(id,p,sz){if(id===0x18538067)return true;if(id===0x1F43B675){out=out||false;return false}if(id!==0x1654AE6B)return p+sz<=len?undefined:false;if(p+sz>len)return false;
  out={a:[],s:[]};ebml(b,p,p+sz,function(id,p,sz){if(id!==0xAE)return;var t={ty:0,l:'',n:'',c:'',f:0},l2='';ebml(b,p,p+sz,function(id,p,sz){if(id===0x83)t.ty=b[p];else if(id===0x86)t.c=txt(b,p,sz);else if(id===0x22B59C)t.l=txt(b,p,sz);else if(id===0x22B59D)l2=txt(b,p,sz);else if(id===0x536E)t.n=txt(b,p,sz);else if(id===0x55AA)t.f=b[p+sz-1];else if(id===0xE1)ebml(b,p,p+sz,function(id,p,sz){if(id===0x9F)t.ch=b[p+sz-1]})});
   t.l=lcode(l2)||(t.l?lcode(t.l):'')||lguess(t.n)||(!t.l&&!l2?'eng':'');if(t.ty===2)out.a.push(t);else if(t.ty===17)out.s.push(t)});return false});return out}
var hdC={};
function probe(u,ms){if(hdC[u])return Promise.resolve(hdC[u]);if(!window.fetch||!window.AbortController)return Promise.resolve(null);var c=new AbortController(),tm;
 return new Promise(function(ok){function end(r){clearTimeout(tm);try{c.abort()}catch(e){}if(r)hdC[u]=r;probe.ab=null;ok(r||null)}tm=setTimeout(function(){end(null)},ms);probe.ab=function(){end(null)};
  fetch(u,{signal:c.signal,cache:'no-store'}).then(function(r){if(!r.ok||!r.body)return end(null);var d=r.body.getReader(),b=new Uint8Array(1<<18),n=0;(function go(){d.read().then(function(x){if(x.done)return end(null);var v=x.value;if(n+v.length>b.length){var q=new Uint8Array(Math.max(b.length*2,n+v.length));q.set(b.subarray(0,n));b=q}b.set(v,n);n+=v.length;var t=mkvTracks(b,n);if(t)return end(t);if(t===false||n>6e6)return end(null);go()}).catch(function(){end(null)})})()}).catch(function(){end(null)})})}
/* laczenie list: telewizor moze pominac sciezki, ktorych nie umie, wiec dopasowujemy tylko przy zgodnej liczbie */
function mergeHdr(me){var h=me.hdr;if(!h)return;function put(l,m){if(l.length!==m.length)return false;l.forEach(function(t,x){var o=m[x];if(!t.l&&o.l)t.l=o.l;var pic=/PGS|VOBSUB|DVBSUB/i.test(o.c),d=[o.f?'wymuszone':'',pic?'obrazkowe, bez obsługi':'',o.n&&!lguess(o.n)?o.n.slice(0,24):/sdh|\bcc\b/i.test(o.n)?'SDH':/forced|wymusz/i.test(o.n)&&!o.f?'wymuszone':''].filter(Boolean);if(d.length&&!t.h){t.d=[t.d].concat(d).filter(Boolean).join(' · ');t.h=1}});return true}
 put(me.tr.a,h.a);put(me.tr.s,h.s)||put(me.tr.s,h.s.filter(function(t){return /^S_TEXT/i.test(t.c)}))}
function noLang(me){return me.tr.a.concat(me.tr.s).some(function(t){return !t.l})}
function applyPref(me){if(me.pref)return;me.pref=1;var al=ls('alang'),sl=ls('slang'),wa=wantTrk(me,'a'),ws=wantTrk(me,'s'),f=wa||me.tr.a.filter(function(t){return lsame(t.l,al)})[0],g=ws===0?null:ws||me.tr.s.filter(function(t){return lsame(t.l,sl)&&!/wymusz|obrazk/.test(t.d)})[0];if(f&&f.x!==me.au&&(wa||!lsame((trk(me.tr.a,me.au)||{}).l,al)))setAudio(f.x,true);setSub(g?g.x:-1,true)}
function trkDone(me){if(P!==me)return;mergeHdr(me);nameTracks(me.tr.a);nameTracks(me.tr.s);applyPref(me);if($('#trk .cols'))tracksPanel()}
/* rozpoznanie po tresci: [jezyk, znaki, czeste slowa] */
var LT_=[['pl',/[ąęłśżźćń]/g,/\b(nie|się|jest|że|tak|na|co|to|mnie)\b/g],['en',/$^/g,/\b(the|you|and|is|what|that|it|of|are)\b/g],['de',/[äöüß]/g,/\b(ich|nicht|das|und|ist|sie|der|wir)\b/g],['cs',/[ěřů]/g,/\b(je|se|to|na|jsem|co|ale)\b/g],['es',/[ñ¿¡]/g,/\b(que|no|el|la|es|por|una|está)\b/g],['fr',/[çêèà]/g,/\b(je|vous|est|pas|les|une|que|c'est)\b/g],['it',/[èòì]/g,/\b(che|non|di|sono|per|una|il)\b/g],['ru',/[ыэъё]/g,/[а-я]{2,}/g],['uk',/[іїєґ]/g,/[а-я]{2,}/g]];
function sniff(t){var b='',m=0,s2=0;t=t.toLowerCase();LT_.forEach(function(l){var s=(t.match(l[1])||[]).length*2+(t.match(l[2])||[]).length;if(s>m){s2=m;m=s;b=l[0]}else if(s>s2)s2=s});return m>=5&&m>=s2*1.4?b:''}
function sniffSub(t){var me=P,k=me&&trk(me.tr.s,me.su);if(!k||k.l)return;k.sx=(k.sx||'')+' '+t;if(k.sx.length<140)return;var l=sniff(k.sx);if(l){k.l=l;nameTracks(me.tr.s);ls('slang',l)}else k.sx=k.sx.slice(-600)}
function readTracks(me,n){if(P!==me||!TV)return;var A=webapis.avplay,all=[],cur=[];try{all=A.getTotalTrackInfo()||[];cur=A.getCurrentStreamInfo()||[]}catch(e){}
 if(!all.length&&!cur.length){if(n<8)setTimeout(function(){readTracks(me,n+1)},1000);return}
 if(!me.got){var a=[],s=[];[].forEach.call(all,function(x){var e=x.extra_info,l=lcode(xi(e,'track_lang'))||lcode(xi(e,'language'))||lcode(xi(e,'lang'));if(x.type==='AUDIO'){var c=+xi(e,'channels');a.push({x:x.index,l:l,d:[c>=8?'7.1':c>=6?'5.1':c===2?'stereo':c===1?'mono':'',xi(e,'fourCC').toUpperCase()].filter(Boolean).join(' · ')})}
  else if(x.type==='TEXT')s.push({x:x.index,l:l,d:''})});me.tr={a:a,s:s};me.got=all.length>0}
 [].forEach.call(cur,function(x){if(x.type==='AUDIO'&&me.au<0)me.au=x.index;if(x.type==='VIDEO'){var w=+xi(x.extra_info,'Width'),h=+xi(x.extra_info,'Height');if(w&&h)me.res=[w,h,codec(xi(x.extra_info,'fourCC'))]}});
 showRes();
 /* druga sesja tylko, gdy konto pozwala na wiecej niz jedno polaczenie; inaczej nastepnym razem czytamy naglowek przed startem */
 if(!me.live&&me.got&&noLang(me)&&me.hdr===undefined){if(+D.con>1){me.hdr=null;probe(url(me.i,me.ep,me.ext),8000).then(function(h){me.hdr=h;trkDone(me)})}else{if(ls('hdr')!==0)ls('hdr',1);trkDone(me)}}else trkDone(me);
 if((!me.res||!me.got)&&n<8)setTimeout(function(){readTracks(me,n+1)},1500)}
function trk(l,x){return l.filter(function(t){return t.x===x})[0]}
function setAudio(x,auto){var me=P;if(!me)return;if(!auto&&want[key(me.i)])delete want[key(me.i)].a;var t=trk(me.tr.a,x);if(!auto&&t)ls('alang',t.l||null);
 if(!D.demo){if(!me.on){me.wau=x;me.au=x;return}try{webapis.avplay.setSelectTrack('AUDIO',x)}catch(e){if(!auto)toast('Telewizor nie przełączył tej ścieżki');return}}
 me.au=x;if(!auto)toast('Dźwięk: '+(t?t.n:''))}
function setSub(x,auto){var me=P;if(!me)return;if(!auto&&want[key(me.i)])delete want[key(me.i)].s;var t=trk(me.tr.s,x);if(!auto)ls('slang',t?t.l||null:null);clearSub();
 if(!D.demo&&TV){try{if(x>=0){webapis.avplay.setSelectTrack('TEXT',x);webapis.avplay.setSilentSubtitle(false)}else webapis.avplay.setSilentSubtitle(true)}catch(e){if(!auto)toast('Telewizor nie włączył tych napisów');return}}
 me.su=x;if(D.demo&&x>=0)subtitle(4000,'Tak będą wyglądać napisy.\nDruga linijka tekstu.','0');if(!auto)toast(t?'Napisy: '+t.n:'Napisy wyłączone')}
function clearSub(){clearTimeout(subtitle.t);var s=$('#sub');if(s)s.textContent=''}
function subtitle(d,t,ty,z){if(P&&P.sd&&!z){var me=P;return setTimeout(function(){if(P===me)subtitle(d,t,ty,1)},P.sd)}var s=$('#sub');if(!s||!P||P.su<0)return;if(String(ty)==='1'){if(!P.img){P.img=1;toast('Te napisy są obrazkowe i telewizor ich nie pokaże. Wybierz inne.')}return}
 clearTimeout(subtitle.t);s.innerHTML='';t=String(t||'').replace(/<br\s*\/?>|\\N/gi,'\n').replace(/<[^>]+>|\{\\[^}]*\}/g,'').trim();if(!t)return;var e=document.createElement('span'),x=document.createElement('textarea');x.innerHTML=t;sniffSub(x.value);e.textContent=x.value;s.appendChild(e);subtitle.t=setTimeout(clearSub,Math.min(15000,Math.max(800,+d||4000)))}
/* ---------- wyglad napisow ---------- */
var sst=ls('sst')||{z:1,c:0,b:0};
function subLook(){var s=$('#sub');if(s)s.className=(s.classList.contains('hd')?'hd ':'')+'z'+sst.z+(sst.c?' ye':'')+(sst.b?' nb':'')}
function lookPanel(fk){function r(h,k,l){return '<div class="lk"><b>'+h+'</b>'+l.map(function(n,x){return '<button class="chip f'+(sst[k]===x?' on':'')+'" data-ss="'+k+':'+x+'">'+n+'</button>'}).join('')+'</div>'}
 var o=P.so||0;panel('<h3>Wygląd napisów</h3>'+r('Rozmiar','z',['Małe','Średnie','Duże','Bardzo duże'])+r('Kolor','c',['Białe','Żółte'])+r('Tło','b',['Ciemne','Bez tła'])+'<div class="lk"><b>Przesunięcie</b><button class="chip f" data-ss="o:-500">Wcześniej</button><span class="ov">'+(o?(o>0?'+':'−')+(Math.abs(o)/1e3).toFixed(1).replace('.',',')+' s':'0 s')+'</span><button class="chip f" data-ss="o:500">Później</button>'+(o?'<button class="chip f" data-ss="o:0">Zeruj</button>':'')+'</div><button class="btn f" data-x>Gotowe</button>','lkp');
 foc(fk&&$('[data-ss="'+fk+'"]')||$('#trk .chip.on'));clearTimeout(subtitle.t);var s=$('#sub');if(s){s.innerHTML='<span>Tak wyglądają napisy.\nZażółć gęślą jaźń.</span>';subtitle.t=setTimeout(clearSub,12000)}}
function lookSet(v){var a=v.split(':'),k=a[0],n=+a[1];if(k==='o'){P.so=n?Math.max(-1e4,Math.min(1e4,(P.so||0)+n)):0;subShift()}else{sst[k]=n;if(!PREVIEW)ls('sst',sst);subLook()}lookPanel(v)}
/* telewizor przesuwa napisy sam (plus = pozniej); gdy odmowi, opozniamy je my, a przyspieszyc sie nie da */
function subShift(){P.sd=0;if(!TV||D.demo)return;try{webapis.avplay.setSubtitlePosition(P.so)}catch(e){if(P.so>0)P.sd=P.so;else if(P.so<0){P.so=0;toast('Telewizor nie pozwala przyspieszyć tych napisów')}}}
/* ---------- czolowka: zakres zapamietany dla serialu ---------- */
var intro=ls('intro')||{};
function inR(){return P&&P.ep&&intro[key(P.i)]}
function introSave(r){if(r)intro[key(P.i)]=r;else delete intro[key(P.i)];if(!PREVIEW)ls('intro',intro)}
function introPanel(){var r=inR(),f=r?r.f:P.nf;panel('<h3>Czołówka</h3><p>'+(r?'Od '+hms(r.f)+' do '+hms(r.t)+' w każdym odcinku tego serialu.':f!=null?'Początek: '+hms(f)+'. Przewiń do końca czołówki i zaznacz go.':'Zatrzymaj na początku czołówki i zaznacz go, potem to samo z końcem. Jeśli odcinek zaczyna się od czołówki, wystarczy koniec.')+'</p><button class="opt f" data-in="f"><b>Tu się zaczyna</b><i>'+hms(P.t)+'</i></button><button class="opt f" data-in="t"><b>Tu się kończy</b><i>'+hms(P.t)+'</i></button>'+(r?'<button class="opt f'+(r.a?' on':'')+'" data-in="a"><b>Pomijaj bez pytania</b><i>'+(r.a?'włączone':'wyłączone')+'</i></button><button class="opt f" data-in="x"><b>Usuń zapamiętaną</b></button>':'')+'<button class="btn f" data-x>Zamknij</button>','one')}
function introAct(a){var r=inR(),t=Math.floor(P.t);if(a==='a'){r.a=r.a?0:1;introSave(r);return introPanel()}closePanel();if(a==='x'){introSave(null);P.nf=null;toast('Czołówka usunięta')}
 else if(a==='f'){if(r&&r.t>t+4){r.f=t;introSave(r)}else{introSave(null);P.nf=t}toast('Początek czołówki: '+hms(t)+'. Teraz zaznacz koniec.')}
 else{var f=r?r.f:P.nf||0;if(t<f+5)return toast('Koniec musi być co najmniej 5 sekund po początku');introSave({f:f,t:t,a:r?r.a:0});P.nf=null;P.sk1=1;toast('Zapamiętane. W kolejnych odcinkach pojawi się „Pomiń czołówkę”.')}introDraw()}
function introDraw(){var b=$('#skip');if(!b)return;var r=inR(),on=!!r&&!P.sk&&!P.sw&&P.t>=r.f&&P.t<r.t-2&&!P.sk1;if(on&&r.a&&P.on){P.sk1=1;b.hidden=true;introGo(r);return toast('Pominięto czołówkę')}if(b.hidden===on)b.hidden=!on}
function introGo(r){r=r||inR();if(!r)return;P.sk1=1;$('#skip').hidden=true;P.sk={from:P.t,to:r.t};jump(P);$('#pl').classList.add('off')}
/* ---------- panel w odtwarzaczu ---------- */
function panel(h,cls){closePanel(true);var e=document.createElement('div');e.id='trk';e.className=cls||'';e.innerHTML=h;panel.b=document.activeElement;$('#pl').appendChild(e);$('#pl').classList.toggle('look',cls==='lkp');$('#sub').classList.toggle('hd',cls!=='lkp');clearTimeout(osd.t);foc($('.on',e)||$('.f',e));var o=$('.on',e);if(o)o.scrollIntoView({block:'center'})}
function closePanel(q){var e=$('#trk');if(!e)return false;if(e.className==='lkp'&&!q)clearSub();e.remove();$('#pl').classList.remove('look');$('#sub').classList.remove('hd');if(!q){foc(panel.b&&document.contains(panel.b)?panel.b:$('[data-p=toggle]'));osd()}return true}
function tracksPanel(){var T=P.tr;function o(at,x,on,n,d){return '<button class="opt f'+(on?' on':'')+'" data-'+at+'="'+x+'"><b>'+esc(n)+'</b>'+(d?'<i>'+esc(d)+'</i>':'')+'</button>'}
 panel('<div class="cols"><div><h3>Dźwięk</h3>'+(T.a.length?T.a.map(function(t){return o('au',t.x,t.x===P.au,t.n,t.d)}).join(''):'<p>Brak innych ścieżek w tym pliku.</p>')+'</div><div><h3>Napisy</h3>'+o('su',-1,P.su<0,'Wyłączone')+(T.s.length?T.s.map(function(t){return o('su',t.x,t.x===P.su,t.n,t.d)}).join(''):'<p>Ten plik nie ma napisów.</p>')+'</div></div><div class="act"><button class="btn f" data-lk>Wygląd napisów</button><button class="btn f" data-x>Zamknij</button></div>')}
/* ---------- program kanalu: wczesniej, teraz, pozniej ---------- */
var G=null;
function canArc(i,p){var n=Date.now()/1e3;return p.s<n-60&&(!!p.a||i.ar>0&&p.s>n-i.ar*86400)}
function dk(t){var d=new Date(t*1e3);return d.getFullYear()+'-'+d.getMonth()+'-'+d.getDate()}
function dn(t){var d=new Date(t*1e3),n=Date.now()/1e3;return dk(t)===dk(n)?'Dziś':dk(t)===dk(n-86400)?'Wczoraj':dk(t)===dk(n+86400)?'Jutro':['nd.','pn.','wt.','śr.','cz.','pt.','sb.'][d.getDay()]+' '+d.getDate()+'.'+(d.getMonth()+1<10?'0':'')+(d.getMonth()+1)}
function guidePanel(){var me=P;panel('<h3>'+esc(me.i.n)+'</h3><div class="gd"></div><button class="btn f" data-x>Zamknij</button>','one');gdLoad(me.i,$('#trk .gd'))}
function guideOpen(i){var o=layer('gdl','<div class="gdt"><button class="ic f" data-close>'+ic('back')+'Wróć</button><h1>'+esc(i.n)+'</h1></div><div class="gd"></div>');foc($('.f',o.el));gdLoad(i,$('.gd',o.el))}
function gdLoad(i,el){var g=G={i:i,el:el,l:[]};el.innerHTML='<p>Pobieram program…</p>';
 epgFull(i,true).then(function(l){return l.length?l:epgGet(i,30,true)}).then(function(l){if(!document.contains(el))return;var n=Date.now()/1e3,c=l.filter(function(p){return p.e>n})[0]||l[l.length-1];g.l=l;if(!l.length){el.innerHTML='<p>Serwer nie podaje programu dla tego kanału.</p>';return}g.d=dk(c.s);gdDraw(g,true)})}
function gdDraw(g,f){var n=Date.now()/1e3,u={},ds=[],i=g.i;g.l.forEach(function(p){var k=dk(p.s);if(!u[k]){u[k]=1;ds.push([k,dn(p.s)])}});var past=g.l.some(function(p){return p.e<=n}),arc=g.l.some(function(p){return canArc(i,p)});
 g.el.innerHTML=chips(ds,g.d,'gday')+'<p class="gn">'+(arc?ic('play')+'Tak oznaczone programy możesz obejrzeć z archiwum. Kliknij późniejszy program, a przypomnę Ci o nim.':past?'Ten kanał nie ma archiwum, wcześniejsze programy są tylko do podglądu.':'Serwer nie podaje, co leciało wcześniej na tym kanale.')+'</p><div class="gl">'+g.l.map(function(p,x){if(dk(p.s)!==g.d)return '';var on=p.s<=n&&p.e>n,a=canArc(i,p);
  return '<button class="pr f'+(on?' on':p.e<=n?' old':'')+(a?' arc':'')+'" data-gp="'+x+'"><i>'+hm(p.s)+'</i><span><b>'+esc(p.t)+'</b>'+(on?'<small>Teraz, do '+hm(p.e)+'</small>':'')+(p.d?'<small class="ds">'+esc(p.d)+'</small>':'')+'</span>'+(a&&!on?ic('play'):p.s>n?gdBell(i,p):'')+'</button>'+(on&&a?'<button class="pr f arc" data-gs="'+x+'"><i></i><span><b>Obejrzyj od początku</b></span>'+ic('play')+'</button>':'')}).join('')+'</div>';
 var c=$('.pr.on',g.el);if(f>=0&&f!==true){c=null;$$('.pr[data-gp]',g.el).forEach(function(b){if(!c||sod(g.l[b.dataset.gp].s)<=f)c=b})}if(f===undefined)foc($('.chip.on',g.el));else foc(c||$('.pr',g.el));var w=$('.gl',g.el);w.scrollTop=c?c.offsetTop-w.offsetTop-w.clientHeight/2+c.offsetHeight/2:0;var h=$('.chips',g.el),o=$('.chip.on',h);h.scrollLeft=o.offsetLeft-h.offsetLeft-h.clientWidth/2+o.offsetWidth/2}
function sod(t){var d=new Date(t*1e3);return d.getHours()*60+d.getMinutes()}
/* strzalki w lewo i w prawo zmieniaja dzien, kursor zostaje przy podobnej godzinie */
function gdSide(dir){var a=document.activeElement,g=G;if(!g||!g.el.contains(a)||!document.contains(g.el)||!(a.classList.contains('pr')||a.dataset.gday))return false;var l=$$('[data-gday]',g.el).map(function(b){return b.dataset.gday}),n=l.indexOf(g.d)+(dir==='right'?1:-1);if(!l[n])return true;var x=a.dataset.gp||a.dataset.gs;g.d=l[n];gdDraw(g,x===undefined?undefined:sod(g.l[x].s));return true}
function gdRem(i,p){return rem.filter(function(r){return r.c===i.id&&r.s===p.s})[0]}
function gdBell(i,p){var h=gdRem(i,p);return '<em class="bl'+(h?' on':'')+'">'+ic('bell')+(h?'Ustawione':'')+'</em>'}
function gdPick(x,st){var i=G.i,p=G.l[x],n=Date.now()/1e3;if(p.s>n){var h=gdRem(i,p),q=$('[data-gp="'+x+'"] .bl',G.el);if(h){remDrop(h);toast('Przypomnienie usunięte')}else remAdd({k:'gd:'+i.id+':'+p.s,t:p.t,s:p.s,e:p.e},i);if(q)q.outerHTML=gdBell(i,p);return}if(p.e>n&&!st){if(P&&P.live&&P.i===i)return closePanel();return play(i)}if(!canArc(i,p))return toast(i.ar>0?'Ten program wypadł już z archiwum':'Tego kanału nie ma w archiwum serwera');play(i,null,0,p)}
/* ---------- archiwum (Xtream timeshift): skoki to nowe polaczenie od innej minuty ---------- */
function arcUrl(me){var a=acc,p=me.arc,o=me.off||0,n=Date.now()/1e3,m=p.st&&p.st.match(/^(\d+)-(\d+)-(\d+) (\d+):(\d+)/),tz=D.tz==null?-new Date(p.s*1e3).getTimezoneOffset()*60:D.tz,t=new Date((m?Date.UTC(+m[1],m[2]-1,+m[3],+m[4],+m[5]):(p.s+tz)*1e3)+o*6e4).toISOString(),w=t.slice(0,10)+':'+t.slice(11,13)+'-'+t.slice(14,16),
  len=Math.max(1,Math.ceil((Math.min(n,p.e+600)-p.s)/60)-o),u=encodeURIComponent(a.user),q=encodeURIComponent(a.pass),v=(arcV+(me.tryn||0))%3;
 return v===1?a.url+'/streaming/timeshift.php?username='+u+'&password='+q+'&stream='+me.i.id+'&start='+w+'&duration='+len:a.url+'/timeshift/'+u+'/'+q+'/'+len+'/'+w+'/'+me.i.id+(v?'.m3u8':'.ts')}
var arcV=ls('arcv')||0;
/* po nagraniu leci nastepny program z archiwum, a gdy dogonimy antene, kanal na zywo */
function arcNext(){var me=P,n=Date.now()/1e3;if(me.arc.e>n)return play(me.i);epgFull(me.i,true).then(function(l){if(P!==me)return;var p=l.filter(function(p){return p.s>=me.arc.e-60})[0];if(p&&canArc(me.i,p)){play(me.i,null,0,p);toast('Następny program: '+p.t)}else play(me.i)})}
function arcStart(){var me=P;toast('Szukam początku programu…');epgFull(me.i,true).then(function(l){if(P!==me)return;var n=Date.now()/1e3,p=l.filter(function(p){return p.s<=n&&p.e>n})[0];if(p&&canArc(me.i,p)){$('#toast').hidden=true;play(me.i,null,0,p)}else toast(p&&n-p.s<61?'Ten program dopiero się zaczął':'Serwer nie podaje początku tego programu')})}
function src(me){return me.arc?arcUrl(me):url(me.i,me.ep,me.ext)}
/* ---------- odtwarzanie bez AVPlay (przegladarka) ---------- */
function startV(me){var v=$('#vid');v.src=me.arc?src(me):url(me.i,me.ep,me.live?'m3u8':me.ext);me.ext='m3u8';v.onloadedmetadata=function(){if(!me.arc)me.d=isFinite(v.duration)?v.duration:0;if(me.at)v.currentTime=me.at;if(v.videoWidth){me.res=[v.videoWidth,v.videoHeight,''];showRes()}};v.onplaying=function(){msg('')};v.onwaiting=function(){msg('Wczytuję…')};v.ontimeupdate=function(){if(P===me&&!me.sk){me.t=v.currentTime;tick()}};v.onended=function(){if(P===me)ended()};v.onerror=function(){fail(me)};var p=v.play();if(p)p.catch(function(){})}
function epgLive(me){epgGet(me.i,6).then(function(l){if(P!==me)return;function draw(){if(P!==me)return;var n=Date.now()/1e3,c=l.filter(function(p){return p.e>n}),a=c[0],e=$('#pl .epg');if(a&&a.s<=n){e.textContent='Teraz: '+hm(a.s)+'–'+hm(a.e)+' '+a.t+(c[1]?'   ·   '+hm(c[1].s)+' '+c[1].t:'');$('#pl .bar i').style.width=(n-a.s)/(a.e-a.s)*100+'%'}else{e.textContent='';$('#pl .bar i').style.width='0'}setTimeout(draw,30000)}draw()})}
/* ---------- czas i przewijanie ---------- */
function tick(){if(!P||P.live)return;introDraw();var t=$$('#pl .tm span');if(!t[0])return;var s=P.sk?P.sk.to:P.t;t[0].textContent=hms(s);t[1].textContent=P.d?hms(P.d):'';$('#pl .bar i').style.width=(P.d?Math.min(100,s/P.d*100):0)+'%';
 var b=$('.skb');b.hidden=!P.sk;if(P.sk){var df=Math.round(P.sk.to-P.sk.from);b.textContent=hms(s)+'  ('+(df<0?'−':'+')+hms(Math.abs(df))+')';b.style.left=Math.max(7,Math.min(93,P.d?s/P.d*100:0))+'%'}
 else if(Math.floor(P.t)%15===0)save()}
function save(){if(!P||!P.pk)return;var fin=P.d&&P.t>=P.d*DONE,k=key(P.i),nx=P.ep&&P.S.l[P.S.n+1];if(P.t>60&&!fin)pos[P.pk]=Math.floor(P.t);else if(fin)delete pos[P.pk];if(fin&&!seen[P.pk]){seenSet(P.pk,true);if(P.ep)snSet(P.i,P.S.l.map(function(e){return e.id}))}
 vers(k).forEach(function(o){var z=key(o);if(z!==k){if(P.t>60&&!P.live)delete cont[z];if(!P.ep&&P.t>60)delete pos[z]}});ls('pos',pos);
 if(fin){if(nx)cont[k]={ts:Date.now(),p:0,e:nx.t,id:nx.id};else delete cont[k]}else if(P.t>60||P.ep&&P.S.n)cont[k]={ts:Date.now(),p:P.d?Math.round(P.t/P.d*100):0,e:P.ep?P.ep.t:'',id:P.ep?P.ep.id:''};ls('cont',cont)}
function btn(){var b=$('[data-p=toggle]');if(b)b.innerHTML=ic(P.on?'pause':'play')+(P.on?'Pauza':'Odtwórz')}
function toggle(){if(!P)return;try{if(!D.demo){if(TV){P.on?webapis.avplay.pause():webapis.avplay.play()}else{P.on?$('#vid').pause():$('#vid').play()}}P.on=!P.on;if(P.on&&P.wau!=null){var w=P.wau;P.wau=null;setTimeout(function(){setAudio(w,true)},400)}}catch(e){}btn();osd()}
/* cel przewijania: obraz skacze dopiero, gdy puscisz przycisk */
function aim(s,wait){if(!P||P.live)return;var me=P;if(!me.sk)me.sk={from:me.t};me.sk.to=Math.max(0,me.d?Math.min(me.d-5,me.arc?Math.max(0,Date.now()/1e3-me.arc.s-90):1/0,s):s);tick();osd();clearTimeout(aim.t);aim.t=setTimeout(function(){jump(me)},wait)}
function jump(me){clearTimeout(aim.t);if(P!==me||!me.sk)return;if(me.sw){aim.t=setTimeout(function(){jump(me)},200);return}
 var to=me.sk.to;me.sk=null;me.t=to;clearSub();if(me.arc){me.off=Math.round(to/60);me.t=me.off*60;me.t0=null;me.rt=0}tick();osd();if(D.demo)return;if(me.arc&&TV){msg('Wczytuję…');me.got=me.pref=0;me.on=true;btn();return startAV(me)}if(!TV){$('#vid').currentTime=to;return}
 var tm;me.sw=true;function fin(){clearTimeout(tm);me.sw=false}tm=setTimeout(fin,8000);try{webapis.avplay.seekTo(Math.floor(to*1000),fin,fin)}catch(e){fin()}}
function seek(d){if(P&&!P.live)aim((P.sk?P.sk.to:P.t)+d,450)}
/* trzymanie strzalki: im dluzej, tym szybciej */
function scrub(dir){if(!P||P.live)return;var n=Date.now(),h=scrub.h;if(!h||h.dir!==dir||h.me!==P||n-h.last>450)h=scrub.h={dir:dir,me:P,t0:n,last:n,st:10};else{var held=(n-h.t0)/1e3,v=held<1.5?60:held<4?150:300;if(P.d)v=Math.min(v,P.d/12);h.st=v*(n-h.last)/1e3;h.last=n}
 aim((P.sk?P.sk.to:P.t)+dir*h.st,700)}
document.addEventListener('keyup',function(e){if(P&&P.sk&&[37,39,412,417].indexOf(e.keyCode)>=0){var me=P;clearTimeout(aim.t);aim.t=setTimeout(function(){jump(me)},450)}});
function dragBar(){var b=$('#pl .bar.f');if(!b)return;var on=false;function at(e){var r=b.getBoundingClientRect();if(P&&P.d)aim(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*P.d,60000)}
 b.addEventListener('pointerdown',function(e){on=true;try{b.setPointerCapture(e.pointerId)}catch(x){}at(e)});b.addEventListener('pointermove',function(e){if(on)at(e)});['pointerup','pointercancel'].forEach(function(n){b.addEventListener(n,function(){if(on&&P){on=false;jump(P)}})})}
function step(n){if(!P)return;if(P.live){var l=catL('live'),k=l.indexOf(P.i);if(k<0){l=D.live;k=l.indexOf(P.i)}play(l[(k+n+l.length)%l.length])}else if(P.S&&P.S.l[P.S.n+n]){var m=P.S.n+n;play(P.i,{l:P.S.l,n:m},pos['ep:'+P.S.l[m].id]||0)}}
function ended(){if(P.arc){if(slp&&slp.ep)return sleepNow();return arcNext()}P.sk=null;P.t=P.d||P.t;save();if(slp&&slp.ep)return sleepNow();if(P.S&&P.S.n<P.S.l.length-1)step(1);else stop()}
function stop(sw){if(!P)return;save();clearInterval(P.iv);clearTimeout(aim.t);clearSub();if(TV){try{webapis.avplay.stop()}catch(e){}try{webapis.avplay.close()}catch(e){}}var v=$('#vid');if(v){v.onerror=null;v.pause();v.removeAttribute('src');v.load()}
 var pr=P.prev,pi=P.i;P=null;$('#player').innerHTML='';if(sw)return;clearTimeout(osd.t);document.body.classList.remove('play');$$('.under').forEach(function(l){l.classList.remove('under')});var tp=L[L.length-1];if(pi.t!=='live'){if(tp&&tp.rd){tp.rd();progDraw(pi);if(!document.contains(pr))pr=$('.go .btn',tp.el)}else progDraw(pi)}if(pr&&document.contains(pr))foc(pr);else foc($('#layers .layer:last-child .f')||$('#view .f'))}
function osd(){var p=$('#pl');if(!p)return;if(p.classList.contains('off')){p.classList.remove('off');pfoc()}clearTimeout(osd.t);osd.t=setTimeout(function(){if(P&&P.on&&!P.sk&&$('#pl')&&!$('#trk'))$('#pl').classList.add('off')},4500)}
document.addEventListener('visibilitychange',function(){if(!P||D.demo)return;if(TV){try{document.hidden?webapis.avplay.suspend():webapis.avplay.restore()}catch(e){}}else if(document.hidden&&P.on)toggle()});
addEventListener('resize',function(){if(P&&TV)rect()});
/* ---------- dotyk i klik ---------- */
document.addEventListener('click',function(e){
 if(RM){e.stopPropagation();e.preventDefault();var rb=e.target.closest('#rem [data-r]');if(rb)remEnd(rb.dataset.r);return}
 if(P&&$('#trk')){var tk=e.target.closest('#trk');if(!tk){e.stopPropagation();return closePanel()}var tb=e.target.closest('button');if(!tb)return;var td=tb.dataset;if('x' in td)return closePanel();if('lk' in td)return lookPanel();if(td.ss)return lookSet(td.ss);if(td.gday){G.d=td.gday;return gdDraw(G)}if(td.gp)return gdPick(+td.gp);if(td.gs)return gdPick(+td.gs,1);if(td.in)return introAct(td.in);if(td.sl){closePanel();return setSleep(td.sl)}if(td.au){setAudio(+td.au);return closePanel()}if(td.su){setSub(+td.su);return closePanel()}return}
 if(P&&e.target.closest('#skip')){e.stopPropagation();return introGo()}
 if(P){var pl=$('#pl');if(pl.classList.contains('off')){e.stopPropagation();e.preventDefault();osd();return}}
 var b=e.target.closest('button,[data-k]');if(P&&!b){if(!e.target.closest('.bar'))$('#pl').classList.add('off');return}if(!b)return;var d=b.dataset;
 if(Date.now()-hSw<500&&(d.open||d.tr)&&!d.hd)return;if(d.hd)return heroGo(+d.hd);if(d.tr)return showTrailer(HE[hn].tr,HE[hn]);
 if(d.p){osd();if(d.p==='close')stop();else if(d.p==='toggle')toggle();else if(d.p==='rw')seek(P.arc?-60:-10);else if(d.p==='ff')seek(P.arc?60:30);else if(d.p==='live')play(P.i);else if(d.p==='start')arcStart();else if(d.p==='tracks')tracksPanel();else if(d.p==='last')goLast();else if(d.p==='intro')introPanel();else if(d.p==='sleep')sleepPanel();else if(d.p==='guide')guidePanel();else step(d.p==='next'?1:-1)}
 else if(d.fav)toggleFav(d.fav);else if('close' in d)closeTop();else if(d.open)open(d.open);else if(d.gd)guideOpen(idx[d.gd]);else if(d.gday){G.d=d.gday;gdDraw(G)}else if(d.gp)gdPick(+d.gp);else if(d.gs)gdPick(+d.gs,1);
 else if(d.who)whoOpen(d.who,d.wid,d.img);else if(d.tab){tab=d.tab;topB=null;$('#view').scrollTop=0;render();foc($('.tab.on'))}else if('cats' in d)catsPanel(d.cats);else if(d.flt)fltPanel(d.flt);else if(d.topo){topO=d.topo;if(!PREVIEW)ls('topo',topO);topDraw()}else if('cat' in d){cat[tab]=d.cat;var sc=b.parentNode.scrollLeft;render();$('#view .chips').scrollLeft=sc;foc($('#view .chip.on'))}else if(d.spf){spf=d.spf;sportDraw()}else if(d.ev)sportOpen(d.ev);else if(d.seg){seg=d.seg;render();foc($('#view .chip.on'))}
 else if(b.id==='upd')update();else if(b.id==='cog')settings();else if(b.id==='off'){if(PREVIEW)toast('Na telewizorze ten przycisk zamknie aplikację');else quit()}else if(b.id==='find'){if(D){tab='search';render();foc($('#q'))}}
 else if(d.k&&(b.classList.contains('card')||b.classList.contains('ch')||b.classList.contains('hero')))open(d.k)},true);
/* ---------- pilot ---------- */
function vis(e){var r=e.getBoundingClientRect();return r.width&&r.height&&!e.disabled?r:null}
function move(dir){if((dir==='left'||dir==='right')&&!RM&&(gdSide(dir)||heroSide(dir)))return;var a=document.activeElement,sc=RM?RM.el:P?$('#trk')||$('#pl'):L.length?L[L.length-1].el:document.body,cur=a&&a.classList.contains('f')&&sc.contains(a)?a.getBoundingClientRect():null;
 if(!cur){foc($$('.f',sc===document.body?$('#view'):sc)[0]||$('.tab'));return}
 var top=$('#top'),view=$('#view');if(dir==='down'&&sc===document.body&&top.contains(a)&&fromBar())return;var sets=sc!==document.body?[$$('.f',sc)]:view.contains(a)?(dir==='up'?[$$('.f',view),[$('.tab.on')||$('#find')]]:[$$('.f',view)]):(dir==='down'?[$$('.f',view)]:[$$('.f',top)]);
 for(var s=0;s<sets.length;s++){var best=null,bs=1e9;sets[s].forEach(function(e){if(e===a)return;var r=vis(e);if(!r)return;var p,o;
   if(dir==='left'||dir==='right'){p=dir==='right'?r.left-cur.right:cur.left-r.right;o=Math.max(0,r.top-cur.bottom,cur.top-r.bottom);if(o>0||p<-8)return}
   else{p=dir==='down'?r.top-cur.bottom:cur.top-r.bottom;o=Math.max(0,r.left-cur.right,cur.left-r.right);if(p<-8&&!(s===1||top.contains(a)))return;p=Math.max(p,0);o+=Math.abs(r.left-cur.left)*.05}
   var v=Math.max(p,0)+o*.12;if(v<bs){bs=v;best=e}});
  if(best){foc(best);best.scrollIntoView({block:best.closest('#top')?'nearest':'center',inline:'center',behavior:'smooth'});if(top.contains(best)||best.closest('.hero'))view.scrollTo({top:0,behavior:'smooth'});return}}}
/* Wstecz w przewinietej liscie przenosi na gorna belke, lista zostaje w miejscu; strzalka w dol wraca tam, gdzie bylismy */
var topB=null;
function toBar(){var v=$('#view'),a=document.activeElement;if(!v.contains(a)||v.scrollTop<200)return false;topB={e:a};foc($('.tab.on')||$('#find'));return true}
function fromBar(){var t=topB,v=$('#view');topB=null;if(!t||!v.contains(t.e))return false;var r=t.e.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return false;foc(t.e);return true}
function upBtn(){var v=$('#view'),b=$('#gup');if(!b){b=document.createElement('button');b.id='gup';b.innerHTML=ic('up')+'Na górę';b.onclick=function(){v.scrollTo({top:0});foc($('.tab.on'))};document.body.appendChild(b)}b.hidden=v.scrollTop<innerHeight*.8;
 if(!b.hidden&&!PREVIEW&&!ls('tipb')){ls('tipb',1);toast('Wskazówka: przycisk Wstecz na pilocie przenosi od razu na górny pasek')}}
function back(){if(RM)return remEnd('no');if(P&&closePanel())return;if(P&&P.sk){P.sk=null;clearTimeout(aim.t);return tick()}if(P)return stop();if(L.length){if(!D)return quit();return closeTop()}if(toBar())return;if(tab!=='home'){tab='home';render();return foc($('.tab.on'))}ask('Zamknąć Adi TV?','','Zamknij',quit)}
function quit(){try{tizen.application.getCurrentApplication().exit()}catch(e){}}
document.addEventListener('keydown',function(e){var k=e.keyCode,inp=e.target.tagName==='INPUT',D4={37:'left',38:'up',39:'right',40:'down'}[k];
 if(k===10009||k===27||(k===8&&!inp)){e.preventDefault();return back()}
 if(inp&&(k===65376||k===65385)){e.target.blur();return foc(e.target)}
 if(RM){if(D4){e.preventDefault();move(D4)}return}
 if(P&&$('#trk')&&(D4||k===13)){if(D4){e.preventDefault();move(D4)}return}
 if(P){var off=$('#pl').classList.contains('off');
  if(k===415||k===19||k===10252){e.preventDefault();if(k===10252||(k===415)!==P.on)toggle();return}if(k===413)return stop();if(k===412||k===417){e.preventDefault();return scrub(k===412?-1:1)}if(k===427)return step(P.live?-1:1);if(k===428)return step(P.live?1:-1);
  if(off){if(k===13&&!$('#skip').hidden){e.preventDefault();return introGo()}if(D4||k===13){e.preventDefault();if(P.live&&(D4==='up'||D4==='down'))return step(D4==='up'?-1:1);if(P.live&&D4==='left')return goLast();if(!P.live&&(D4==='left'||D4==='right')){osd();return scrub(D4==='left'?-1:1)}osd()}return}osd();
  if(e.target.classList.contains('bar')&&(D4==='left'||D4==='right'||k===13)){e.preventDefault();if(k===13){if(P.sk)jump(P);else toggle()}else scrub(D4==='left'?-1:1);return}}
 if(D4){if(inp&&(D4==='left'||D4==='right')&&e.target.value)return;e.preventDefault();move(D4)}});
['mousemove'].forEach(function(n){document.addEventListener(n,function(){if(P&&!$('#pl').classList.contains('off'))osd()})});
try{['MediaPlayPause','MediaPlay','MediaPause','MediaStop','MediaRewind','MediaFastForward','ChannelUp','ChannelDown'].forEach(function(k){try{tizen.tvinputdevice.registerKey(k)}catch(e){}})}catch(e){}
$('#view').addEventListener('scroll',function(){$('#top').classList.toggle('solid',this.scrollTop>80);upBtn()});
/* ---------- synchronizacja miedzy urzadzeniami ----------
   Ulubione, obejrzane i miejsca zatrzymania przez posrednika Adiego (telefon/posrednik.js, magazyn DANE).
   syn: wspolna mapa {"f|vod:5":[czas zmiany, wartosc albo null po usunieciu]}, wygrywa nowsza zmiana.
   Kazde urzadzenie wysyla calosc i dostaje calosc, wiec zgubiony zapis naprawia sie sam. */
var synT=0,synB=false,synA=false,synAt=0,synE='';
/* adres domyslny, ten sam co w telefon/most.js; pusty zapis = wylaczone przez Adiego */
var POSR='https://aditv.adi7804.workers.dev';
function synUrl(){if(PREVIEW)return '';var u=ls('posrednik');return u==null?POSR:u}
function synTabs(){return {f:fav,s:seen,n:sn,c:cont,p:pos}}
function synScan(M){var T=synTabs(),first=!Object.keys(M).length,n=Date.now(),c={};
 Object.keys(T).forEach(function(t){Object.keys(T[t]).forEach(function(k){var v=T[t][k],z=t+'|'+k,o=M[z];c[z]=1;if(!o)M[z]=[first?+(t==='f'||t==='s'?v:v.ts)||1:n,v];else if(JSON.stringify(o[1])!==JSON.stringify(v))M[z]=[n,v]})});
 Object.keys(M).forEach(function(z){if(c[z])return;if(M[z][1]!==null)M[z]=[n,null];else if(n-M[z][0]>15552e6)delete M[z]})}
function synMerge(M,R){var T=synTabs(),ch={};Object.keys(R).forEach(function(z){var r=R[z],l=M[z],m=z.match(/^([fsncp])\|(.+)$/);if(!m||!Array.isArray(r)||!(+r[0]>0))return;
  if(l&&(l[0]>r[0]||l[0]===r[0]&&JSON.stringify(l[1])>=JSON.stringify(r[1])))return;var same=l&&JSON.stringify(l[1])===JSON.stringify(r[1]);M[z]=[+r[0],r[1]===undefined?null:r[1]];if(same)return;
  if(r[1]==null){if(!(m[2] in T[m[1]]))return;delete T[m[1]][m[2]]}else T[m[1]][m[2]]=r[1];ch[m[1]]=1});return ch}
function synSoon(){if(synA||synT||!acc||!synUrl())return;synT=setTimeout(synGo,4000)}
/* w trakcie filmu nie ruszamy zapisow, wracamy do tego po seansie */
function synGo(){clearTimeout(synT);synT=0;if(!acc||!synUrl()||!D||D.demo)return Promise.resolve(false);if(P||synB){synT=setTimeout(synGo,15000);return Promise.resolve(false)}
 synB=true;var a=acc,M=ls('syn')||{};synScan(M);ls('syn',M);
 return new Promise(function(ok,no){var x=new XMLHttpRequest();x.open('POST',synUrl()+'/syn');x.timeout=30000;x.onload=function(){var r=null;try{r=JSON.parse(x.responseText)}catch(e){}if(x.status===200&&r&&r.d)ok(r.d);else no(new Error(x.status===401?'Pośrednik odrzucił login.':x.status===501?'W Cloudflare brakuje magazynu DANE.':'Pośrednik nie obsługuje synchronizacji (kod '+x.status+').'))};
  x.onerror=x.ontimeout=function(){no(new Error('Brak połączenia z pośrednikiem.'))};x.send(JSON.stringify({u:a.user,p:a.pass,d:M}))})
 .then(function(R){synB=false;if(acc!==a)return false;if(P){synSoon();return false}synScan(M);var ch=synMerge(M,R);synA=true;ls('syn',M);if(ch.f)ls('fav',fav);if(ch.s)ls('seen',seen);if(ch.n)ls('sn',sn);if(ch.c)ls('cont',cont);if(ch.p)ls('pos',pos);synA=false;synAt=Date.now();synE='';
   if((ch.f||ch.s||ch.n||ch.c||ch.p)&&!L.length&&tab!=='search'){var f=document.activeElement,k=f&&f.dataset.k;render(true);if(k&&!document.contains(f))foc($('#view [data-k="'+CSS.escape(k)+'"]')||$('.tab.on'))}return true},
  function(e){synB=false;synE=e.message;return false})}
function synTxt(){return !synUrl()?'wyłączona':synE?synE:synAt?'działa, ostatnio o '+hm(synAt/1e3):'włączona'}
function synPanel(){var o=layer('log','<form><h1>Synchronizacja</h1><p>Wspólne ulubione, obejrzane i „Oglądaj dalej” na telewizorze, telefonie i tablecie. Wpisz adres swojego pośrednika z Cloudflare. Na każdym urządzeniu musi być ten sam login IPTV.</p><label>Adres pośrednika<input class="f" name="adr" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="nazwa.workers.dev"></label><p class="err" role="alert"></p><div class="act" style="margin:0"><button class="btn p f" type="submit">Zapisz i sprawdź</button><button class="btn f" type="button" data-close>Wróć</button></div></form>'),f=$('form',o.el),er=$('.err',f);
 f.adr.value=synUrl();foc(f.adr);f.onsubmit=function(e){e.preventDefault();var u=f.adr.value.trim().replace(/^https?:\/\//i,'').replace(/\/.*$/,'');
  if(!u){if(document.documentElement.classList.contains('ip')){er.textContent='Na tym urządzeniu pośrednik jest potrzebny także do list.';return}ls('posrednik','');closeTop();return toast('Synchronizacja wyłączona')}
  if(!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u)){er.textContent='Adres jest niepoprawny.';return}
  ls('posrednik','https://'+u);er.textContent='Sprawdzam…';synE='';synGo().then(function(ok){if(!document.contains(f))return;if(!ok){er.textContent=synE||'Spróbuj jeszcze raz za chwilę.';return}closeTop();render(true);toast('Synchronizacja działa. Ulubione: '+Object.keys(fav).length)})}}
document.addEventListener('visibilitychange',function(){if(P)return;if(document.hidden){if(synT)synGo()}else if(Date.now()-synAt>6e4)synGo()});
/* ---------- aktualizacja aplikacji (start.js) ---------- */
var UPD=window.ADITV||null,touched=false;
['keydown','click','touchstart'].forEach(function(n){document.addEventListener(n,function(){touched=true},true)});
function started(){if(!UPD)return;var m=UPD.ok();if(m)toast(m);setTimeout(function(){UPD.check().then(function(r){if(r.s==='new'){if(!touched&&!P&&!L.length)location.reload();else toast('Nowa wersja Adi TV '+r.v+' włączy się przy następnym uruchomieniu')}else if(r.s==='shell')toast('Wersja '+r.v+' wymaga instalacji przez Apps2Samsung')})},3000)}
function appUpdate(){if(!UPD)return;UPD.check().then(function(r){if(r.s==='shell')return toast('Wersja '+r.v+' wymaga instalacji przez Apps2Samsung');if(r.s!=='new')return;
 (function go(){if(P||busy||topBusy)return setTimeout(go,1000);toast('Włączam nową wersję Adi TV '+r.v+'…',true);setTimeout(function(){location.reload()},1800)})()})}
/* ---------- start ---------- */
/* Skrot z iPhone'a dokleja do polecenia uruchomienia slowo "ulubione"; zwykle uruchomienie otwiera Start */
function runArgs(){try{var c=tizen.application.getCurrentApplication().getRequestedAppControl().appControl,o=[];for(var i=0;i<c.data.length;i++)o.push(c.data[i].key+'='+[].slice.call(c.data[i].value).join(','));return o.join('; ')}catch(e){return ''}}
var RA=runArgs();
function startView(){var c=/ulubione/i.test(RA)&&favs('live').length;tab=c?'live':'home';if(c)cat.live='*fav';render();foc(c&&$('#view [data-k]')||$('#view .f')||$('.tab'))}
/* aplikacja byla juz wlaczona: telewizor tylko ja pokazuje, wiec polecenie skrotu trzeba odczytac jeszcze raz */
function runAgain(ev){var n=runArgs(),z=n!==RA;RA=n;if(!ev&&!z||!/ulubione/i.test(n)||!D||RM)return;if(P)stop();while(L.length)closeTop();startView()}
window.addEventListener('appcontrol',function(){runAgain(true)});
document.addEventListener('visibilitychange',function(){if(!document.hidden)runAgain(false)});
$('#find').innerHTML=ic('find');$('#upd').innerHTML=ic('upd')+'<span>Aktualizuj</span>';$('#cog').innerHTML=ic('cog');$('#off').innerHTML=ic('off')+'<span>Wyjdź</span>';
if(PREVIEW){useData(Demo.make());if(!Object.keys(fav).length){fav={'series:41':3,'vod:5':2,'vod:9':1.5,'series:47':1.2,'live:92':1}}if(!Object.keys(cont).length)cont={'vod:14':{ts:4,p:62},'series:42':{ts:3,p:35,e:'Odcinek 4'},'vod:2':{ts:2,p:18},'series:45':{ts:1,p:80,e:'Odcinek 2'}};eps=Demo.eps();seen={'vod:6':1,'vod:9':1,'ep:d11':1,'ep:d12':2,'ep:d13':3};sn={'series:41':[3,12],'series:44':[8,8]};pos['ep:d14']=900;cont['series:41']={ts:5,p:33,e:'Odcinek 4',id:'d14'};pos['vod:2']=980;if(!rch.length)rch=['92','90','94','96'];render();foc($('.hero .f'))}
else if(acc)idb('readonly',function(s){return s.get('data')}).then(function(x){if(x&&x.vod){useData(x);startView();topLoad();setTimeout(epCheck,8000);started();synGo();/* biblioteka sprzed 1.7.0 nie wie, ktore kanaly maja archiwum */if(RAW.live.some(function(i){return i.ar===undefined}))setTimeout(update,4000)}else{D=null;render();login();started();update()}});
else{render();login();started()}
})();
