'use strict';
/* Tryb demo: zmyslone tytuly i wygenerowane kadry, zeby zobaczyc wyglad bez serwera */
var Demo=(function(){
function art(n,b){var a=window.DEMO_ART&&DEMO_ART[n];return a?a[b?1:0]:''}
var V=[['Ostatni prom na Hel',0],['Orbita 9',1],['Zima w Dolinie',3],['Nocna zmiana',2],['Szlak bez mapy',0],['Las, który pamięta',2],['Sygnał z Tytana',1],['Wyprawa Kapitana',3],['Dach świata',0],['Neonowa ulica',2],['Niedźwiedzia puszcza',3],['Cisza w Bieszczadach',2],['Przylądek burz',0],['Jutro o piątej',2],['Grań',0],['Mała astronautka',3]];
var S=[['Komisariat Port',0],['Kolonia',1],['Wieżowiec',2],['Leśni',2],['Polana',3],['Schronisko',0],['Kod czerwony',2],['Latarnicy',0],['Zaginiony szlak',0],['Misja Mars',3]];
var L=['Jeden HD','Dwójka HD','Sport Arena','Sport Max','Kino Noc','Kino Akcja','Bajkowo','Mini Świat','Wiadomości 24','Planeta','Muza','Podróże'],LC=[0,0,1,1,2,2,3,3,0,4,4,4];
function make(){var now=Math.floor(Date.now()/1e3),y=new Date().getFullYear();
 function m(t,o){return function(a,i){return {t:t,id:String(o+i),n:a[0],img:art(o+i),b:art(o+i,1),c:String(a[1]),a:now-86400*((i*5)%23)-i*60,y:y-((i*3)%5),r:(6.4+((i*7)%30)/10).toFixed(1),x:'mp4',p:'Przykładowy opis. Po podłączeniu serwera pojawi się tu prawdziwy opis, obsada i ocena z Twojego IPTV.',rd:''}}}
 return {demo:true,ts:Date.now(),top:{vod:[2,9,1,4,10,7,15,5,12,14].map(function(n){return 'vod:'+n}),series:[41,46,42,40,49,44,47,43,48,45].map(function(n){return 'series:'+n})},vod:V.map(m('vod',1)),series:S.map(m('series',40)),live:L.map(function(n,i){return {t:'live',id:String(90+i),n:n,img:'',b:'',c:String(LC[i]),a:0,y:0,r:'',x:'',p:'',rd:''}}),
 cats:{vod:[['0','Dramat i przygoda'],['1','Sci-fi'],['2','Thriller'],['3','Bajki dla dzieci']],series:[['0','Obyczajowe'],['1','Sci-fi'],['2','Kryminał'],['3','Bajki dla dzieci']],live:[['0','Ogólne'],['1','Sport'],['2','Filmowe'],['3','Bajki'],['4','Dokument i muzyka']]}}}
function info(){var o={};[1,2].forEach(function(s){o[s]=[];for(var i=1;i<=6;i++)o[s].push({id:'d'+s+i,n:i,t:'Odcinek '+i,x:'mp4',d:'45 min'})});return o}
return {make:make,info:info,art:art}})();
