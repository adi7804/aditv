"""Rysuje ikony dyscyplin do app/style.css (miedzy znacznikami IKONY SPORT).
Zrodlo: Microsoft Fluent Emoji (MIT), paczka npm @iconify-json/fluent-emoji.
Uruchom: python narzedzia/ikony_sport.py sciezka/do/icons.json   (potrzebny playwright i Pillow; zwykle niepotrzebny)"""
import base64,io,json,pathlib,re,sys
from PIL import Image
from playwright.sync_api import sync_playwright
M={'noga':'soccer-ball','kosz':'basketball','siatka':'volleyball','tenis':'tennis','walki':'boxing-glove','judo':'martial-arts-uniform','reczna':'person-playing-handball','hokej':'ice-hockey','zima':'skier','snow':'snowboarder','sanki':'sled','curling':'curling-stone','lyzwy':'ice-skate','moto':'racing-car','zuzel':'motorcycle','kolar':'person-biking','nfl':'american-football','rugby':'rugby-football','golf':'flag-in-hole','dart':'bullseye','snooker':'pool-8-ball','badm':'badminton','bieg':'person-running','plyw':'person-swimming','zagle':'sailboat','wiosla':'person-rowing-boat','inne':'trophy'}
I=json.load(open(sys.argv[1]));W=I.get('width',32);S=112;out=[]
with sync_playwright() as p:
    g=p.chromium.launch().new_page(viewport={'width':S,'height':S})
    for k,n in M.items():
        g.set_content('<style>body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s</svg>'%(S,S,W,W,I['icons'][n]['body']))
        b=io.BytesIO();Image.open(io.BytesIO(g.screenshot(omit_background=True))).save(b,'WEBP',quality=88,method=6)
        out.append('.si-%s{background-image:url(data:image/webp;base64,%s)}'%(k,base64.b64encode(b.getvalue()).decode()))
f=pathlib.Path(__file__).resolve().parent.parent/'app'/'style.css';c=f.read_text(encoding='utf-8')
a,z='/* IKONY SPORT: ikony_sport.py */','/* KONIEC IKON */'
c=re.sub(re.escape(a)+'.*?'+re.escape(z)+'\n','',c,flags=re.S).rstrip('\n')+'\n'
f.write_bytes((c+a+'\n'+'\n'.join(out)+'\n'+z+'\n').encode('utf-8'));print(len(''.join(out)))
