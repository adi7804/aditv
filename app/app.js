'use strict';
(function(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var PREVIEW=!!window.ADITV_PREVIEW,TV=!!(window.webapis&&window.webapis.avplay);
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function safeImg(u){u=String(u||'');return /^(https?:|data:image\/)/i.test(u)?u:''}
function cssUrl(u){return "url('"+u.replace(/['\\()\s]/g,function(c){return '%'+c.charCodeAt(0).toString(16).padStart(2,'0')})+"')"}
var IC={off:'<path d="M12 3v9M6.500 6.500a8 8 0 1 0 11 0"/>',play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14"/>',star:'<path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3L12 17l-5.6 3.2 1.2-6.3L3 9.6l6.3-.8z"/>',find:'<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',upd:'<path d="M20 11a8 8 0 0 0-14.5-4L3 9.500M3 4v5.500h5.500M4 13a8 8 0 0 0 14.500 4L21 14.500M21 20v-5.500h-5.500"/>',cog:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',x:'<path d="M5 5l14 14M19 5L5 19"/>',back:'<path d="M11 6l-6 6 6 6M5 12h14"/>',rw:'<path d="M11 6l-7 6 7 6zM20 6l-7 6 7 6z"/>',ff:'<path d="M13 6l7 6-7 6zM4 6l7 6-7 6z"/>',up:'<path d="M6 15l6-6 6 6"/>',dn:'<path d="M6 9l6 6 6-6"/>'};
function ic(n){return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>'}
/* ---------- pamiec ---------- */
function ls(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem('aditv.'+k));if(v===null)localStorage.removeItem('aditv.'+k);else localStorage.setItem('aditv.'+k,JSON.stringify(v))}catch(e){return null}}
function idb(mode,fn){return new Promise(function(ok){try{var q=indexedDB.open('aditv',1);q.onupgradeneeded=function(){q.result.createObjectStore('kv')};q.onerror=function(){ok(null)};q.onsuccess=function(){try{var tx=q.result.transaction('kv',mode),r=fn(tx.objectStore('kv'));tx.oncomplete=function(){ok(r.result);q.result.close()};tx.onerror=tx.onabort=function(){ok(null)}}catch(e){ok(null)}}}catch(e){ok(null)}})}
var acc=PREVIEW?null:ls('acc'),D=null,fav=ls('fav')||{},pos=ls('pos')||{},cont=ls('cont')||{},idx={},tab='home',seg='all',cat={live:'',vod:'',series:''},q='';
function key(i){return i.t+':'+i.id}
function index(){idx={};['live','vod','series'].forEach(function(t){D[t].forEach(function(i){idx[key(i)]=i;i.f=fold(i.n)})})}
function fold(s){return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ł/g,'l')}
/* ---------- serwer (Xtream Codes) ---------- */
function api(a,act,extra){var u=a.url+'/player_api.php?username='+encodeURIComponent(a.user)+'&password='+encodeURIComponent(a.pass)+(act?'&action='+act:'')+(extra||'');
 return new Promise(function(ok,no){var x=new XMLHttpRequest();x.open('GET',u);x.timeout=90000;
  x.onload=function(){if(x.status===401||x.status===403)return no(new Error('Serwer odrzucił login lub hasło.'));if(x.status!==200)return no(new Error('Serwer odpowiedział błędem '+x.status+'.'));try{ok(JSON.parse(x.responseText))}catch(e){no(new Error('Serwer nie odpowiedział w formacie Xtream Codes. Sprawdź adres.'))}};
  x.onerror=function(){no(new Error('Brak połączenia z serwerem. Sprawdź adres i internet.'))};x.ontimeout=function(){no(new Error('Serwer nie odpowiada (minął czas).'))};x.send()})}
function yearOf(o,n){var m=String(o.releaseDate||o.release_date||o.year||'').match(/(19|20)\d\d/)||String(n).match(/\(((?:19|20)\d\d)\)/)||String(n).match(/[-–]\s*((?:19|20)\d\d)\s*$/);if(!m)return 0;m=m[0].match(/\d{4}/);return +m[0]}
function backdrop(o){var b=o&&o.backdrop_path;return safeImg(Array.isArray(b)?b[0]:b)}
function norm(t,o){var n=o.name||o.title||'Bez tytułu';return {t:t,id:String(t==='series'?o.series_id:o.stream_id),n:n,img:safeImg(t==='series'?o.cover:o.stream_icon),c:String(o.category_id||''),a:+(t==='series'?o.last_modified:o.added)||0,y:yearOf(o,n),r:+o.rating>0?String(o.rating):+o.rating_5based>0?String(o.rating_5based*2):'',x:o.container_extension||'mp4',p:o.plot||'',tm:+(o.tmdb||o.tmdb_id)>0?String(o.tmdb||o.tmdb_id):'',b:backdrop(o),rd:String(o.releaseDate||o.release_date||'')}}
function fetchAll(a,old,step){return api(a).then(function(r){
  if(!r||!r.user_info||+r.user_info.auth===0)throw new Error('Serwer odrzucił login lub hasło.');
  if(r.user_info.status&&r.user_info.status!=='Active')throw new Error('Konto nieaktywne (status: '+r.user_info.status+').');
  var N={ts:Date.now(),cats:{},exp:+r.user_info.exp_date||0,con:r.user_info.max_connections||'',bad:[]},p=Promise.resolve();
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
 fetchAll(acc,D,function(m){toast(m,true)}).then(function(N){var c={live:0,vod:0,series:0};['live','vod','series'].forEach(function(t){N[t].forEach(function(i){if(!seen[key(i)])c[t]++})});
  setData(N);toast((c.live+c.vod+c.series?'Zaktualizowano. Nowe filmy: '+c.vod+', seriale: '+c.series+', kanały: '+c.live:'Zaktualizowano, brak nowych pozycji')+(N.bad.length?'. Nie pobrano: '+N.bad.join(', '):''));render();topLoad(true)})
 .catch(function(e){toast(e.message)}).then(function(){busy=false;$('#upd').classList.remove('busy')})}
function setData(N){D=N;index();topMatch();if(!N.demo)idb('readwrite',function(s){return s.put(N,'data')})}
/* ---------- wyglad ---------- */
var TABS=[['home','Start'],['live','Kanały'],['vod','Filmy'],['series','Seriale'],['added','Nowo dodane'],['fresh','Nowości'],['fav','Ulubione']];
var TN={live:'Kanał',vod:'Film',series:'Serial'};
function fb(i){return '<span class="fb">'+esc(i.n)+'</span>'}
function isNew(i){return i.a>Date.now()/1e3-7*86400}
/* ocena w skali 0-10, np. 7,4 */
function rate(i){var v=parseFloat(String(i.r).replace(',','.'));if(v>10&&v<=100)v/=10;return v>0&&v<=10?v.toFixed(1).replace('.',','):''}
function rateH(i){var v=i.t==='live'?'':rate(i);return v?'<span class="rt" aria-label="Ocena '+v+'">'+v+'</span>':''}
function card(i){return '<button class="card f '+i.t+'" data-k="'+esc(key(i))+'">'+(i.t!=='live'&&isNew(i)?'<span class="new">Nowe</span>':'')+rateH(i)+(fav[key(i)]?'<span class="hrt">'+ic('star')+'</span>':'')+'<span class="th">'+(i.img?'<img loading="lazy" alt="" src="'+esc(i.img)+'">':fb(i))+'</span><span class="nm">'+esc(i.n)+'</span>'+(i.t==='live'?'':'<span class="yr">'+TN[i.t]+(i.y?', '+i.y:'')+'</span>')+'</button>'}
function conts(){return Object.keys(cont).filter(function(k){return idx[k]}).sort(function(a,b){return cont[b].ts-cont[a].ts}).slice(0,20)}
function contRow(){var l=conts();return l.length?'<section><h2>Oglądaj dalej</h2><div class="row">'+l.map(function(k){var i=idx[k],c=cont[k],m=i.b||i.img;return '<button class="card cw f" data-k="'+esc(k)+'">'+rateH(i)+'<span class="th">'+(m?'<img loading="lazy" alt="" src="'+esc(m)+'">':fb(i))+'<span class="pb"><i style="width:'+(+c.p||0)+'%"></i></span></span><span class="nm">'+esc(i.n)+(c.e?', '+esc(c.e):'')+'</span></button>'}).join('')+'</div></section>':''}
function bgH(i){var m=i.b||i.img;return m?'<div class="bg'+(i.b?'':' soft')+'" style="background-image:'+esc(cssUrl(m))+'"></div>':''}
/* prawdziwy kadr do banera: filmy maja go dopiero w szczegolach */
function heroInfo(i){if(D.demo||i.b||i.t!=='vod'||i.hi)return;i.hi=1;api(acc,'get_vod_info','&vod_id='+encodeURIComponent(i.id)).then(function(r){var n=r&&r.info||{};i.b=backdrop(n);i.p=i.p||n.plot||n.description||'';var h=$('.hero');if(tab!=='home'||!h||h.dataset.k!==key(i))return;var a=document.activeElement,o=a&&h.contains(a)?(a.dataset.open?'[data-open]':'[data-fav]'):'';h.outerHTML=hero(i);if(o)foc($('.hero '+o))}).catch(function(){})}
document.addEventListener('error',function(e){var m=e.target;if(m.tagName!=='IMG')return;var c=m.closest('[data-k]'),i=c&&idx[c.dataset.k];if(i&&m.parentNode)m.parentNode.innerHTML=fb(i);else m.style.visibility='hidden'},true);
function rowH(t,l){return l.length?'<section><h2>'+t+'</h2><div class="row">'+l.slice(0,24).map(card).join('')+'</div></section>':''}
function byAdd(a,b){return b.a-a.a}
function byFresh(a,b){return b.y-a.y||(b.rd>a.rd?1:b.rd<a.rd?-1:0)||b.a-a.a}
function added(t){return D[t].slice().sort(byAdd)}
function fresh(t){var y=new Date().getFullYear(),l=D[t].filter(function(i){return i.y>=y-1&&i.y<=y+1});return l.sort(byFresh)}
function mix(f,cmp){return f('vod').slice(0,600).concat(f('series').slice(0,600)).sort(cmp)}
function favs(t){return Object.keys(fav).sort(function(a,b){return fav[b]-fav[a]}).map(function(k){return idx[k]}).filter(function(i){return i&&(!t||i.t===t)})}
function like(t,re){var ok={};D.cats[t].forEach(function(c){if(re.test(fold(c[1])))ok[c[0]]=1});return D[t].filter(function(i){return ok[i.c]})}
function hero(i){return '<div class="hero" data-k="'+esc(key(i))+'">'+bgH(i)+'<div class="sh"></div>'+(i.img&&!i.b?'<img class="po" alt="" src="'+esc(i.img)+'">':'')+'<div class="tx"><div class="meta"><span class="ty '+i.t+'">'+TN[i.t]+'</span>'+(i.y?'<span>'+i.y+'</span>':'')+(rate(i)?'<span>Ocena '+rate(i)+'</span>':'')+'<span>Ostatnio dodane</span></div><h1>'+esc(i.n)+'</h1>'+(i.p?'<p>'+esc(i.p)+'</p>':'')+'<div class="act"><button class="btn p f" data-open="'+esc(key(i))+'">'+ic('play')+'Oglądaj</button><button class="btn f'+(fav[key(i)]?' on':'')+'" data-fav="'+esc(key(i))+'">'+ic('star')+'Ulubione</button></div></div></div>'}
function empty(h,p){return '<div class="empty"><h2>'+h+'</h2><p>'+p+'</p></div>'}
var more=[],io=null;
function grid(l,el){more=l.slice();var g=document.createElement('div');g.className='grid'+(l[0]&&l[0].t==='live'?' lv':'');el.appendChild(g);var s=document.createElement('div');s.style.height='1px';el.appendChild(s);
 function add(){g.insertAdjacentHTML('beforeend',more.splice(0,60).map(card).join(''));if(!more.length&&io)io.disconnect()}
 if(io)io.disconnect();add();io=new IntersectionObserver(function(e){if(e[0].isIntersecting&&more.length)add()},{root:$('#view'),rootMargin:'1200px'});io.observe(s)}
function chips(list,on,attr){return '<div class="chips">'+list.map(function(c){return '<button class="chip f'+(c[0]===on?' on':'')+'" data-'+attr+'="'+esc(c[0])+'">'+esc(c[1])+'</button>'}).join('')+'</div>'}
function render(keep){var v=$('#view'),st=v.scrollTop;
 v.className=tab==='home'?'home':'';$('#tabs').innerHTML=TABS.map(function(t){return '<button class="tab f'+(t[0]===tab?' on':'')+'" data-tab="'+t[0]+'">'+t[1]+'</button>'}).join('');
 if(io)io.disconnect();if(!D){v.innerHTML='';return}
 if(tab==='home'){var A=mix(added,byAdd);v.innerHTML=(A[0]?hero(A[0]):'')+contRow()+'<div id="t10">'+topH()+'</div>'+rowH('Ulubione',favs())+rowH('Nowo dodane filmy',added('vod'))+rowH('Nowo dodane seriale',added('series'))+rowH('Nowości '+new Date().getFullYear(),mix(fresh,byFresh))+rowH('Sport',like('live',/sport/))+rowH('Bajki',like('live',/bajk|dzie|kids|anim/).slice(0,6).concat(like('vod',/bajk|dzie|kids|anim/).sort(byAdd).slice(0,10),like('series',/bajk|dzie|kids|anim/).sort(byAdd).slice(0,8)))+rowH('Kanały',D.live);if(A[0])heroInfo(A[0])}
 else if(tab==='search'){v.innerHTML='<div class="pg"><h1>Szukaj</h1><div class="srch"><input class="f" id="q" type="search" autocomplete="off" placeholder="Tytuł filmu, serialu lub nazwa kanału" aria-label="Szukaj"></div><div id="res"></div></div>';$('#q').value=q;results();$('#q').addEventListener('input',function(){q=this.value;clearTimeout(results.t);results.t=setTimeout(results,250)})}
 else{var t=tab,l,h='<div class="pg"><h1>'+TABS.filter(function(x){return x[0]===t})[0][1]+'</h1>';
  if(D[t]){l=cat[t]?D[t].filter(function(i){return i.c===cat[t]}):D[t];if(t!=='live')l=l.slice().sort(byAdd);h+=chips([['','Wszystkie']].concat(D.cats[t]),cat[t],'cat')}
  else{var F=t==='added'?added:t==='fresh'?fresh:null,cm=t==='added'?byAdd:byFresh,sg=[['all','Wszystko'],['vod','Filmy'],['series','Seriale']];if(t==='fav')sg.push(['live','Kanały']);else if(seg==='live')seg='all';
   h+='<p class="sub">'+(t==='added'?'Ostatnio wgrane na serwer, od najnowszych':t==='fresh'?'Premiery z ostatnich dwóch lat, od najnowszych':'Filmy, seriale i kanały oznaczone gwiazdką')+'</p>'+chips(sg,seg,'seg');l=F?(seg==='all'?mix(F,cm):F(seg)):favs(seg==='all'?'':seg)}
  v.innerHTML=h+'</div>';if(l.length)grid(l,v);else v.insertAdjacentHTML('beforeend',t==='fav'?empty('Tu trafią Twoje ulubione','Otwórz film, serial lub kanał i wybierz gwiazdkę.'):empty('Nic tu jeszcze nie ma','Wybierz inną kategorię albo naciśnij Aktualizuj.'))}
 v.scrollTop=keep?st:0}
function results(){var r=$('#res');if(!r)return;var s=fold(q.trim());if(s.length<2){r.innerHTML='<p class="sub">Wpisz co najmniej 2 litery.</p>';return}
 function f(t){return D[t].filter(function(i){return i.f.indexOf(s)>=0})}r.innerHTML=rowH('Filmy',f('vod'))+rowH('Seriale',f('series'))+rowH('Kanały',f('live'))||empty('Brak wyników','Spróbuj krótszego fragmentu tytułu.')}
function toast(m,stay){var t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){t.hidden=true},stay?90000:5000)}
/* ---------- warstwy ---------- */
var L=[];
function layer(cls,html){var e=document.createElement('div');e.className='layer '+cls;e.innerHTML=html;var o={el:e,prev:document.activeElement,pk:document.activeElement&&document.activeElement.dataset.k};L.push(o);$('#layers').appendChild(e);return o}
function closeTop(){var o=L.pop();if(!o)return;o.el.remove();var p=o.prev&&document.contains(o.prev)?o.prev:o.pk&&$('[data-k="'+CSS.escape(o.pk)+'"]');if(p)p.focus({preventScroll:true})}
function foc(e){if(e)e.focus({preventScroll:true})}
function toggleFav(k){if(fav[k])delete fav[k];else fav[k]=Date.now();ls('fav',fav);toast(fav[k]?'Dodano do ulubionych':'Usunięto z ulubionych');$$('[data-fav]').forEach(function(b){if(b.dataset.fav===k)b.classList.toggle('on',!!fav[k])});
 var a=document.activeElement,inV=a&&$('#view').contains(a);render(true);if(inV)foc($('#view [data-fav="'+CSS.escape(k)+'"]'))}
function hms(s){s=Math.max(0,Math.floor(s));var h=Math.floor(s/3600),m=Math.floor(s/60)%60,z=s%60;return (h?h+':':'')+(h&&m<10?'0':'')+m+':'+(z<10?'0':'')+z}
function open(k){var i=idx[k];if(!i)return;if(i.t==='live')return play(i);
 var P=pos[k],o=layer('det','<button class="ic f x" data-close>'+ic('back')+'Wróć</button>'+'<div class="bk">'+bgH(i)+'<div class="sh"></div></div><div class="in" data-k="'+esc(k)+'"><div class="po">'+(i.img?'<img alt="" src="'+esc(i.img)+'">':fb(i))+'</div><div><div class="meta"><span class="ty '+i.t+'">'+TN[i.t]+'</span>'+(i.y?'<span>'+i.y+'</span>':'')+(rate(i)?'<span>Ocena '+rate(i)+'</span>':'')+'<span class="du"></span></div><h1>'+esc(i.n)+'</h1><div class="act">'+(i.t==='vod'?'<button class="btn p f" data-go="'+(P?'r':'0')+'">'+ic('play')+(P?'Wznów od '+hms(P):'Oglądaj')+'</button>'+(P?'<button class="btn f" data-go="0">Od początku</button>':''):'')+'<button class="btn f'+(fav[k]?' on':'')+'" data-fav="'+esc(k)+'">'+ic('star')+'Ulubione</button></div><p class="pl">'+esc(i.p)+'</p><p class="cr"></p><div class="ser"></div></div></div>');
 foc($('.act .f',o.el));
 $$('[data-go]',o.el).forEach(function(b){b.onclick=function(){play(i,null,b.dataset.go==='r'?pos[k]:0)}});
 function fill(n){if(!n)return;if(n.plot||n.description)$('.pl',o.el).textContent=n.plot||n.description;var c=[n.genre,n.cast||n.actors].filter(Boolean).join(' · ');$('.cr',o.el).textContent=c;if(n.duration&&i.t==='vod')$('.du',o.el).textContent=n.duration}
 if(i.t==='vod'){if(!D.demo)api(acc,'get_vod_info','&vod_id='+encodeURIComponent(i.id)).then(function(r){fill(r&&r.info)}).catch(function(){})}
 else if(D.demo)seasons(o,i,Demo.info());
 else{$('.ser',o.el).textContent='Pobieram odcinki…';api(acc,'get_series_info','&series_id='+encodeURIComponent(i.id)).then(function(r){fill(r.info);var E=r.episodes||{},S={};Object.keys(E).forEach(function(s){(E[s]||[]).forEach(function(e){var n=e.season||s;(S[n]=S[n]||[]).push({id:e.id,n:e.episode_num,t:e.title||'Odcinek '+e.episode_num,x:e.container_extension||'mp4',d:e.info&&e.info.duration||''})})});seasons(o,i,S)}).catch(function(e){$('.ser',o.el).textContent=e.message||'Nie udało się pobrać odcinków.'})}}
function seasons(o,i,S){var box=$('.ser',o.el),ks=Object.keys(S),all=[];if(!ks.length){box.textContent='Serwer nie podał odcinków.';return}ks.forEach(function(s){all=all.concat(S[s])});
 function draw(s){box.innerHTML=chips(ks.map(function(k){return [k,'Sezon '+k]}),s,'sz')+'<div class="eps">'+S[s].map(function(e){return '<button class="ep f" data-e="'+all.indexOf(e)+'"><b>'+esc(e.n)+'</b><span>'+esc(e.t)+'</span><i>'+(pos['ep:'+e.id]?'od '+hms(pos['ep:'+e.id]):esc(e.d))+'</i></button>'}).join('')+'</div>';
  $$('[data-sz]',box).forEach(function(b){b.onclick=function(){draw(b.dataset.sz);foc($('.chip.on',box))}});$$('[data-e]',box).forEach(function(b){b.onclick=function(){play(i,{l:all,n:+b.dataset.e},pos['ep:'+all[+b.dataset.e].id]||0)}})}
 draw(ks[0]);if(L[L.length-1]===o&&!$('[data-go]',o.el))foc($('.ep',box))}
/* ---------- logowanie i ustawienia ---------- */
function login(){var a=acc||{},o=layer('log','<form><h1>Podłącz swoje IPTV</h1><p>'+(PREVIEW?'To tylko podgląd wyglądu. Dane wpiszesz dopiero w aplikacji na telewizorze.':'Dane Xtream Codes od dostawcy. Zostają tylko na tym telewizorze.')+'</p><label>Adres serwera<input class="f" name="url" inputmode="url" autocapitalize="off" autocomplete="off" placeholder="https://adres-serwera"></label><label>Login<input class="f" name="user" autocapitalize="off" autocomplete="off"></label><label>Hasło<input class="f" name="pass" type="password" autocomplete="off"></label><p class="err" role="alert"></p><div class="act" style="margin:0"><button class="btn p f" type="submit">Połącz</button><button class="btn f" type="button" data-demo>Zobacz demo</button>'+(D?'<button class="btn f" type="button" data-close>Wróć</button>':'')+'</div></form>'),f=$('form',o.el);
 f.url.value=a.url||'';f.user.value=a.user||'';if(PREVIEW)$$('input',f).forEach(function(i){i.disabled=true});
 $('[data-demo]',f).onclick=function(){D=Demo.make();index();L.length=0;$('#layers').innerHTML='';tab='home';render();foc($('.hero .f'))};
 f.onsubmit=function(e){e.preventDefault();var er=$('.err',f);if(PREVIEW){er.textContent='W podglądzie logowanie jest wyłączone.';return}
  if(busy)return;var u=f.url.value.trim().replace(/\/(player_api|get)\.php.*$/,'').replace(/\/+$/,'');if(u&&!/^https?:\/\//i.test(u))u='http://'+u;var n={url:u,user:f.user.value.trim(),pass:f.pass.value};if(!n.url||!n.user||!n.pass){er.textContent='Uzupełnij adres, login i hasło.';return}
  busy=true;er.textContent='Łączę…';fetchAll(n,null,function(m){er.textContent=m}).then(function(N){acc=n;ls('acc',n);setData(N);L.length=0;$('#layers').innerHTML='';tab='home';render();foc($('#view .f')||$('.tab'));toast('Gotowe. Filmy: '+N.vod.length+', seriale: '+N.series.length+', kanały: '+N.live.length);topLoad(true)}).catch(function(x){er.textContent=x.message}).then(function(){busy=false})};
 foc(PREVIEW?$('[data-demo]',f):f.url)}
function settings(){if(!D)return login();var d=function(t){return t?new Date(t).toLocaleString('pl-PL',{dateStyle:'medium',timeStyle:'short'}):'brak danych'},o=layer('log','<div class="set"><h1 style="font-size:3.4rem">Ustawienia</h1><div><div class="kv"><span>Serwer</span><b>'+esc(D.demo?'tryb demo':acc.url)+'</b></div><div class="kv"><span>Ostatnia aktualizacja</span><b>'+d(D.ts)+'</b></div>'+(D.demo?'':'<div class="kv"><span>Konto ważne do</span><b>'+(D.exp?d(D.exp*1e3):'bez terminu')+'</b></div>')+'<div class="kv"><span>Wersja aplikacji</span><b>'+esc(UPD?UPD.v+', aktualizuje się sama':'podgląd')+'</b></div><div class="kv"><span>W bibliotece</span><b>'+D.vod.length+' filmów, '+D.series.length+' seriali, '+D.live.length+' kanałów</b></div></div><div class="act"><button class="btn p f" data-chg>'+(D.demo?'Podłącz IPTV':'Zmień serwer')+'</button>'+'<button class="btn f" data-top>'+(ls('tmdb')?'Klucz Top 10':'Włącz Top 10')+'</button>'+(D.demo?'':'<button class="btn f" data-out>Wyloguj i usuń dane</button>')+'<button class="btn f" data-close>Wróć</button></div></div>');
 $('[data-chg]',o.el).onclick=function(){closeTop();login()};$('[data-top]',o.el).onclick=function(){if(D.demo&&!PREVIEW)return toast('Najpierw podłącz swoje IPTV');closeTop();topKey()};var b=$('[data-out]',o.el);if(b)b.onclick=function(){ask('Wylogować i usunąć dane logowania z telewizora?','Ulubione zostaną.','Wyloguj',function(){acc=null;ls('acc',null);idb('readwrite',function(s){return s.delete('data')});D=null;idx={};L.length=0;$('#layers').innerHTML='';render();login()})};foc($('.btn',o.el))}
function ask(h,p,y,fn){var o=layer('dlg','<div role="dialog"><h2>'+h+'</h2><p style="color:var(--dim);margin-top:.8rem">'+p+'</p><div class="act"><button class="btn p f" data-y>'+y+'</button><button class="btn f" data-close>Anuluj</button></div></div>');$('[data-y]',o.el).onclick=function(){closeTop();fn()};foc($('[data-close]',o.el))}
/* ---------- Top 10 (ranking tygodnia z TMDB, tylko tytuly z Twojego IPTV) ---------- */
var top10=ls('top')||{ts:0,raw:null,m:{vod:[],series:[]}},topBusy=null;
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
 var used={};return hit.filter(function(h){var k=h&&key(h.i);return k&&!used[k]&&(used[k]=1)}).slice(0,10).map(function(h){return key(h.i)})}
function topMatch(){if(!D||D.demo||!top10.raw)return;top10.m={vod:match('vod',top10.raw.vod),series:match('series',top10.raw.series)};ls('top',top10);topDraw()}
function topGet(k){function list(t,p){var l=[],q=Promise.resolve();[1,2,3,4,5].forEach(function(n){q=q.then(function(){return tmdb('trending/'+p+'/week?language=pl-PL&page='+n,k)}).then(function(r){(r.results||[]).forEach(function(o){l.push([String(o.id),o.title||o.name||'',o.original_title||o.original_name||'',String(o.release_date||o.first_air_date||'').slice(0,4)])})})});return q.then(function(){return l})}
 return list('vod','movie').then(function(v){return list('series','tv').then(function(s){return {vod:v,series:s}})})}
function topLoad(force){var k=ls('tmdb');if(!k||PREVIEW||!D||D.demo||topBusy||!force&&Date.now()-top10.ts<864e5)return;
 topBusy=topGet(k).then(function(r){if(ls('tmdb')!==k)return;top10={ts:Date.now(),raw:r,m:{}};topMatch()}).catch(function(){}).then(function(){topBusy=null})}
function cardT(k,n){return card(idx[k]).replace('class="card f','class="card t10 f').replace('">','"><span class="rk" aria-label="Miejsce '+(n+1)+'">'+(n+1)+'</span>')}
function topH(){var m=D.demo?D.top:ls('tmdb')?top10.m:null;if(!m)return '';return [['vod','Top 10 filmów w tym tygodniu'],['series','Top 10 seriali w tym tygodniu']].map(function(s){var l=(m[s[0]]||[]).filter(function(k){return idx[k]});return l.length?'<section><h2>'+s[1]+'</h2><div class="row">'+l.map(cardT).join('')+'</div></section>':''}).join('')}
function topDraw(){var b=$('#t10');if(!b)return;var a=document.activeElement,k=a&&b.contains(a)?a.dataset.k:'';b.innerHTML=topH();if(k)foc($('[data-k="'+CSS.escape(k)+'"]',b)||$('.hero .f'))}
function topKey(){var o=layer('log','<form><h1>Top 10</h1><p>'+(PREVIEW?'To tylko podgląd. Klucz wpiszesz w aplikacji na telewizorze.':'Wpisz darmowy klucz API z themoviedb.org (32 znaki). Zostaje tylko na tym telewizorze. Puste pole wyłącza ranking.')+'</p><label>Klucz API<input class="f" name="k" autocapitalize="off" autocomplete="off" spellcheck="false"></label><p class="err" role="alert"></p><div class="act" style="margin:0"><button class="btn p f" type="submit">Zapisz</button><button class="btn f" type="button" data-close>Wróć</button></div><p>Dane: TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.</p></form>'),f=$('form',o.el),er=$('.err',f),wait=false;
 f.k.value=ls('tmdb')||'';f.k.disabled=PREVIEW;foc(PREVIEW?$('[data-close]',f):f.k);
 f.onsubmit=function(e){e.preventDefault();if(PREVIEW||wait)return;var k=f.k.value.trim().toLowerCase();
  if(!k){ls('tmdb',null);closeTop();topDraw();return toast('Top 10 wyłączone')}
  if(!/^[0-9a-f]{32}$/.test(k)){er.textContent='Klucz ma 32 znaki: cyfry i litery od a do f.';return}
  wait=true;er.textContent='Pobieram ranking…';topGet(k).then(function(r){ls('tmdb',k);top10={ts:Date.now(),raw:r,m:{}};topMatch();if(L[L.length-1]===o)closeTop();toast('Top 10 gotowe. W Twoim IPTV znaleziono filmy: '+(top10.m.vod||[]).length+', seriale: '+(top10.m.series||[]).length)}).catch(function(x){er.textContent=x.message}).then(function(){wait=false})}}
/* ---------- odtwarzacz ---------- */
var P=null;
function url(i,ep,ext){var a=acc,b='/'+encodeURIComponent(a.user)+'/'+encodeURIComponent(a.pass)+'/';return i.t==='live'?a.url+'/live'+b+i.id+'.'+ext:i.t==='vod'?a.url+'/movie'+b+i.id+'.'+i.x:a.url+'/series'+b+ep.id+'.'+ep.x}
function play(i,S,at){var prev=P?P.prev:document.activeElement;stop(true);
 var ep=S&&S.l[S.n],live=i.t==='live';P={i:i,S:S,ep:ep,live:live,at:at||0,t:0,d:0,on:true,prev:prev,pk:live?null:ep?'ep:'+ep.id:key(i),ext:'ts',id:Math.random()};var me=P;
 $('#player').innerHTML=(D.demo?'<div id="fake"></div>':TV?'<object id="av" type="application/avplayer"></object>':'<video id="vid" playsinline></video>')+'<div id="pl"><div id="msg">Wczytuję…</div><button class="ic f x" data-p="close">'+ic('back')+'Wróć</button><div class="g"><h2></h2><p class="epg"></p>'+(live?'':'<div class="bar"><i></i></div><div class="tm"><span>0:00</span><span></span></div>')+'<div class="act"><button class="btn p f" data-p="toggle" aria-label="Pauza"></button>'+(live?'<button class="btn f" data-p="prev">'+ic('up')+'Poprzedni</button><button class="btn f" data-p="next">'+ic('dn')+'Następny</button>':'<button class="btn f" data-p="rw">'+ic('rw')+'10 s</button><button class="btn f" data-p="ff">30 s'+ic('ff')+'</button>'+(S&&S.n<S.l.length-1?'<button class="btn f" data-p="next">Następny odcinek</button>':''))+'<button class="btn f'+(fav[key(i)]?' on':'')+'" data-fav="'+esc(key(i))+'">'+ic('star')+'Ulubione</button></div></div></div>';
 $('#pl h2').textContent=i.n;if(ep)$('.epg').textContent=ep.t;
 $$('#layers .layer').forEach(function(l){l.classList.add('under')});document.body.classList.add('play');btn();foc($('[data-p=toggle]'));osd();
 var bar=$('.bar');if(bar)bar.onclick=function(e){var r=bar.getBoundingClientRect();if(P.d)seek((e.clientX-r.left)/r.width*P.d)};
 if(D.demo){var bg=i.b||Demo.art(4,1);if(bg)$('#fake').style.backgroundImage=cssUrl(bg);P.d=live?0:5400;P.t=P.at;$('#msg').textContent='Tryb demo: tu będzie leciał obraz';setTimeout(function(){if(P===me&&$('#msg'))$('#msg').hidden=true},2500);P.iv=setInterval(function(){if(P&&P.on){P.t++;tick()}},1000);tick();if(live)$('.epg').textContent='Teraz: przykładowy program, potem: kolejny program';return}
 if(live)epg(me);if(TV)startAV(me);else startV(me)}
function msg(m){var e=$('#msg');if(e){e.hidden=!m;e.textContent=m||''}}
function fail(me){if(P!==me)return;if(me.live&&me.ext==='ts'){me.ext='m3u8';return TV?startAV(me):startV(me)}msg('Nie da się teraz odtworzyć tej pozycji. '+(me.live?'Spróbuj innego kanału.':'Spróbuj ponownie za chwilę.'));osd()}
function startAV(me){var A=webapis.avplay;try{A.close()}catch(e){}
 try{A.open(url(me.i,me.ep,me.ext));
  A.setListener({onbufferingstart:function(){if(P===me)msg('Wczytuję…')},onbufferingcomplete:function(){if(P===me)msg('')},oncurrentplaytime:function(t){if(P===me&&!me.live){me.t=t/1000;tick()}},onstreamcompleted:function(){if(P===me)ended()},onerror:function(){fail(me)},onevent:function(){},onsubtitlechange:function(){},ondrmevent:function(){}});
  rect();A.prepareAsync(function(){if(P!==me)return;msg('');if(!me.live){try{me.d=A.getDuration()/1000}catch(e){}}if(me.at>0)A.seekTo(Math.floor(me.at*1000),function(){if(P===me)A.play()},function(){if(P===me)A.play()});else A.play()},function(){fail(me)})}catch(e){fail(me)}}
function rect(){var k=1920/document.documentElement.clientWidth;try{webapis.avplay.setDisplayRect(0,0,1920,Math.round(innerHeight*k));webapis.avplay.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX')}catch(e){}}
function startV(me){var v=$('#vid');v.src=url(me.i,me.ep,me.live?'m3u8':me.ext);me.ext='m3u8';v.onloadedmetadata=function(){me.d=isFinite(v.duration)?v.duration:0;if(me.at)v.currentTime=me.at};v.onplaying=function(){msg('')};v.onwaiting=function(){msg('Wczytuję…')};v.ontimeupdate=function(){if(P===me){me.t=v.currentTime;tick()}};v.onended=function(){if(P===me)ended()};v.onerror=function(){fail(me)};var p=v.play();if(p)p.catch(function(){})}
function epg(me){function un(s){try{return decodeURIComponent(escape(atob(s)))}catch(e){return ''}}
 api(acc,'get_short_epg','&stream_id='+encodeURIComponent(me.i.id)+'&limit=2').then(function(r){var l=r&&r.epg_listings||[];if(P===me&&l[0])$('.epg').textContent='Teraz: '+un(l[0].title)+(l[1]?', potem: '+un(l[1].title):'')}).catch(function(){})}
function tick(){if(!P||P.live)return;var t=$$('.tm span');if(!t[0])return;t[0].textContent=hms(P.t);t[1].textContent=P.d?hms(P.d):'';$('.bar i').style.width=(P.d?Math.min(100,P.t/P.d*100):0)+'%';if(Math.floor(P.t)%15===0)save()}
function save(){if(!P||!P.pk)return;if(P.t>60&&(!P.d||P.t<P.d*.95))pos[P.pk]=Math.floor(P.t);else if(P.d&&P.t>=P.d*.95)delete pos[P.pk];ls('pos',pos);
 var k=key(P.i);if(P.d&&P.t>=P.d*.95)delete cont[k];else if(P.t>60||P.ep&&P.S.n)cont[k]={ts:Date.now(),p:P.d?Math.round(P.t/P.d*100):0,e:P.ep?P.ep.t:''};ls('cont',cont)}
function btn(){var b=$('[data-p=toggle]');if(b)b.innerHTML=ic(P.on?'pause':'play')+(P.on?'Pauza':'Odtwórz')}
function toggle(){if(!P)return;try{if(!D.demo){if(TV){P.on?webapis.avplay.pause():webapis.avplay.play()}else{P.on?$('#vid').pause():$('#vid').play()}}P.on=!P.on}catch(e){}btn();osd()}
function seek(s){if(!P||P.live)return;var me=P;s=Math.max(0,P.d?Math.min(P.d-5,s):s);P.t=s;tick();osd();if(D.demo)return;clearTimeout(seek.t);seek.t=setTimeout(function(){if(P!==me)return;if(TV){try{webapis.avplay.seekTo(Math.floor(me.t*1000),function(){},function(){})}catch(e){}}else $('#vid').currentTime=me.t},350)}
function step(n){if(!P)return;if(P.live){var l=cat.live?D.live.filter(function(i){return i.c===cat.live}):D.live,k=l.indexOf(P.i);if(k<0){l=D.live;k=l.indexOf(P.i)}play(l[(k+n+l.length)%l.length])}else if(P.S&&P.S.l[P.S.n+n]){var m=P.S.n+n;play(P.i,{l:P.S.l,n:m},pos['ep:'+P.S.l[m].id]||0)}}
function ended(){P.t=P.d||P.t;save();if(P.S&&P.S.n<P.S.l.length-1)step(1);else stop()}
function stop(sw){if(!P)return;save();clearInterval(P.iv);if(TV){try{webapis.avplay.stop()}catch(e){}try{webapis.avplay.close()}catch(e){}}var v=$('#vid');if(v){v.onerror=null;v.pause();v.removeAttribute('src');v.load()}
 var pr=P.prev;P=null;$('#player').innerHTML='';if(sw)return;clearTimeout(osd.t);document.body.classList.remove('play');$$('.under').forEach(function(l){l.classList.remove('under')});if(pr&&document.contains(pr))foc(pr);else foc($('#layers .layer:last-child .f')||$('#view .f'))}
function osd(){var p=$('#pl');if(!p)return;p.classList.remove('off');clearTimeout(osd.t);osd.t=setTimeout(function(){if(P&&P.on&&$('#pl'))$('#pl').classList.add('off')},4500)}
document.addEventListener('visibilitychange',function(){if(!P||D.demo)return;if(TV){try{document.hidden?webapis.avplay.suspend():webapis.avplay.restore()}catch(e){}}else if(document.hidden&&P.on)toggle()});
addEventListener('resize',function(){if(P&&TV)rect()});
/* ---------- dotyk i klik ---------- */
document.addEventListener('click',function(e){
 if(P){var pl=$('#pl');if(pl.classList.contains('off')){e.stopPropagation();e.preventDefault();osd();return}}
 var b=e.target.closest('button,[data-k]');if(P&&!b){if(!e.target.closest('.bar'))$('#pl').classList.add('off');return}if(!b)return;var d=b.dataset;
 if(d.p){osd();if(d.p==='close')stop();else if(d.p==='toggle')toggle();else if(d.p==='rw')seek(P.t-10);else if(d.p==='ff')seek(P.t+30);else step(d.p==='next'?1:-1)}
 else if(d.fav)toggleFav(d.fav);else if('close' in d)closeTop();else if(d.open)open(d.open);
 else if(d.tab){tab=d.tab;render();foc($('.tab.on'))}else if('cat' in d){cat[tab]=d.cat;var sc=b.parentNode.scrollLeft;render();$('#view .chips').scrollLeft=sc;foc($('#view .chip.on'))}else if(d.seg){seg=d.seg;render();foc($('#view .chip.on'))}
 else if(b.id==='upd')update();else if(b.id==='cog')settings();else if(b.id==='off'){if(PREVIEW)toast('Na telewizorze ten przycisk zamknie aplikację');else quit()}else if(b.id==='find'){if(D){tab='search';render();foc($('#q'))}}
 else if(d.k&&(b.classList.contains('card')||b.classList.contains('hero')))open(d.k)},true);
/* ---------- pilot ---------- */
function vis(e){var r=e.getBoundingClientRect();return r.width&&r.height&&!e.disabled?r:null}
function move(dir){var a=document.activeElement,sc=P?$('#pl'):L.length?L[L.length-1].el:document.body,cur=a&&a.classList.contains('f')&&sc.contains(a)?a.getBoundingClientRect():null;
 if(!cur){foc($$('.f',sc===document.body?$('#view'):sc)[0]||$('.tab'));return}
 var top=$('#top'),view=$('#view'),sets=sc!==document.body?[$$('.f',sc)]:view.contains(a)?(dir==='up'?[$$('.f',view),[$('.tab.on')||$('#find')]]:[$$('.f',view)]):(dir==='down'?[$$('.f',view)]:[$$('.f',top)]);
 for(var s=0;s<sets.length;s++){var best=null,bs=1e9;sets[s].forEach(function(e){if(e===a)return;var r=vis(e);if(!r)return;var p,o;
   if(dir==='left'||dir==='right'){p=dir==='right'?r.left-cur.right:cur.left-r.right;o=Math.max(0,r.top-cur.bottom,cur.top-r.bottom);if(o>0||p<-8)return}
   else{p=dir==='down'?r.top-cur.bottom:cur.top-r.bottom;o=Math.max(0,r.left-cur.right,cur.left-r.right);if(p<-8&&!(s===1||top.contains(a)))return;p=Math.max(p,0);o+=Math.abs(r.left-cur.left)*.05}
   var v=Math.max(p,0)+o*.12;if(v<bs){bs=v;best=e}});
  if(best){foc(best);best.scrollIntoView({block:best.closest('#top')?'nearest':'center',inline:'center',behavior:'smooth'});if(top.contains(best)||best.closest('.hero'))view.scrollTo({top:0,behavior:'smooth'});return}}}
function back(){if(P)return stop();if(L.length){if(!D)return quit();return closeTop()}if(tab!=='home'){tab='home';render();return foc($('.tab.on'))}ask('Zamknąć Adi TV?','','Zamknij',quit)}
function quit(){try{tizen.application.getCurrentApplication().exit()}catch(e){}}
document.addEventListener('keydown',function(e){var k=e.keyCode,inp=e.target.tagName==='INPUT',D4={37:'left',38:'up',39:'right',40:'down'}[k];
 if(k===10009||k===27||(k===8&&!inp)){e.preventDefault();return back()}
 if(inp&&(k===65376||k===65385)){e.target.blur();return foc(e.target)}
 if(P){var off=$('#pl').classList.contains('off');
  if(k===415||k===19||k===10252){e.preventDefault();if(k===10252||(k===415)!==P.on)toggle();return}if(k===413)return stop();if(k===412)return seek(P.t-30);if(k===417)return seek(P.t+30);if(k===427)return step(P.live?-1:1);if(k===428)return step(P.live?1:-1);
  if(off){if(D4||k===13){e.preventDefault();if(P.live&&(D4==='up'||D4==='down'))return step(D4==='up'?-1:1);if(!P.live&&D4==='left')return seek(P.t-10);if(!P.live&&D4==='right')return seek(P.t+30);osd()}return}osd()}
 if(D4){if(inp&&(D4==='left'||D4==='right')&&e.target.value)return;e.preventDefault();move(D4)}});
['mousemove'].forEach(function(n){document.addEventListener(n,function(){if(P&&!$('#pl').classList.contains('off'))osd()})});
try{['MediaPlayPause','MediaPlay','MediaPause','MediaStop','MediaRewind','MediaFastForward','ChannelUp','ChannelDown'].forEach(function(k){try{tizen.tvinputdevice.registerKey(k)}catch(e){}})}catch(e){}
$('#view').addEventListener('scroll',function(){$('#top').classList.toggle('solid',this.scrollTop>80)});
/* ---------- aktualizacja aplikacji (start.js) ---------- */
var UPD=window.ADITV||null,touched=false;
['keydown','click','touchstart'].forEach(function(n){document.addEventListener(n,function(){touched=true},true)});
function started(){if(!UPD)return;var m=UPD.ok();if(m)toast(m);setTimeout(function(){UPD.check().then(function(r){if(r.s==='new'){if(!touched&&!P&&!L.length)location.reload();else toast('Nowa wersja Adi TV '+r.v+' włączy się przy następnym uruchomieniu')}else if(r.s==='shell')toast('Wersja '+r.v+' wymaga instalacji przez Apps2Samsung')})},3000)}
function appUpdate(){if(!UPD)return;UPD.check().then(function(r){if(r.s==='shell')return toast('Wersja '+r.v+' wymaga instalacji przez Apps2Samsung');if(r.s!=='new')return;
 (function go(){if(P||busy||topBusy)return setTimeout(go,1000);toast('Włączam nową wersję Adi TV '+r.v+'…',true);setTimeout(function(){location.reload()},1800)})()})}
/* ---------- start ---------- */
$('#find').innerHTML=ic('find');$('#upd').innerHTML=ic('upd')+'<span>Aktualizuj</span>';$('#cog').innerHTML=ic('cog');$('#off').innerHTML=ic('off')+'<span>Wyjdź</span>';
if(PREVIEW){D=Demo.make();index();if(!Object.keys(fav).length){fav={'series:41':3,'vod:5':2,'vod:9':1.5,'series:47':1.2,'live:92':1}}if(!Object.keys(cont).length)cont={'vod:14':{ts:4,p:62},'series:42':{ts:3,p:35,e:'Odcinek 4'},'vod:2':{ts:2,p:18},'series:45':{ts:1,p:80,e:'Odcinek 2'}};render();foc($('.hero .f'))}
else if(acc)idb('readonly',function(s){return s.get('data')}).then(function(x){if(x&&x.vod){D=x;index();render();foc($('#view .f')||$('.tab'));topLoad();started()}else{D=null;render();login();started();update()}});
else{render();login();started()}
})();
