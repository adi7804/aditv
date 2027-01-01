"""Buduje gry: aktualizacja.json (pobiera ja telewizor), plik .wgt (instalacja) i podglad.
Uruchom: python narzedzia/zbuduj_gry.py [gry|zwierzatka]   (wystarczy sam Python 3)"""
import base64,json,pathlib,re,sys,zipfile
R=pathlib.Path(__file__).resolve().parent.parent
WGT={'gry':'GryDlaDzieci','zwierzatka':'NaszeZwierzatka'}
start=(R/'wspolne'/'start.js').read_text(encoding='utf-8')
shell=int(re.search(r'SHELL=(\d+)',start).group(1))
for app in sys.argv[1:] or WGT:
    Z=R/app/'zrodlo';h=(Z/'index.html').read_text(encoding='utf-8')
    V=re.search(r'<widget[^>]* version="(\d+\.\d+\.\d+)"',(Z/'config.xml').read_text(encoding='utf-8')).group(1)
    css,js=[],[]
    def take(m): (css if m[1]=='style' else js).append(m[2]);return ''
    rest=re.sub(r'<(style|script)>(.*?)</\1>',take,h,flags=re.S)
    body=re.search(r'<body>(.*)</body>',rest,re.S)[1].strip();title=re.search(r'<title>(.*?)</title>',h)[1]
    p={'app':app,'v':V,'shell':shell,'css':'\n'.join(css),'body':body,'js':js}
    w=lambda f,s:f.write_bytes(s.encode('utf-8'))
    w(R/app/'aktualizacja.json',json.dumps(p,ensure_ascii=False))
    built=dict(p,url=f'https://raw.githubusercontent.com/adi7804/aditv/main/{app}/aktualizacja.json')
    page=f'<!DOCTYPE html>\n<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title></head><body><script src="wbudowana.js"></script><script src="start.js"></script></body></html>'
    with zipfile.ZipFile(R/(WGT[app]+'.wgt'),'w',zipfile.ZIP_DEFLATED) as z:
        for f in sorted(Z.iterdir()):
            if f.name!='index.html': z.write(f,f.name)
        z.writestr('index.html',page);z.writestr('start.js',start);z.writestr('wbudowana.js','window.WGT='+json.dumps(built,ensure_ascii=False)+';')
    font=lambda m:'url(data:font/woff2;base64,'+base64.b64encode((Z/m[1]).read_bytes()).decode()+')'
    w(R/f'podglad-{app}.html',re.sub(r'url\(([\w-]+\.woff2)\)',font,h))
    print('Gotowe:',app,V)

# Gry na kamere: osobna aplikacja (podpis Partner) z ta sama trescia i tymi samymi aktualizacjami co gry
if not sys.argv[1:] or 'gry' in sys.argv[1:]:
    G=R/'gry'/'zrodlo';K=R/'kamera'/'zrodlo'
    V=re.search(r'<widget[^>]* version="(\d+\.\d+\.\d+)"',(G/'config.xml').read_text(encoding='utf-8')).group(1)
    assert f'version="{V}"' in (K/'config.xml').read_text(encoding='utf-8'),'kamera/zrodlo/config.xml musi miec te sama wersje co gry'
    p=json.loads((R/'gry'/'aktualizacja.json').read_text(encoding='utf-8'))
    built=dict(p,url='https://raw.githubusercontent.com/adi7804/aditv/main/gry/aktualizacja.json',tylko='kamera')
    page='<!DOCTYPE html>\n<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gry na kamerę</title></head><body><script src="wbudowana.js"></script><script src="start.js"></script></body></html>'
    with zipfile.ZipFile(R/'GryNaKamere.wgt','w',zipfile.ZIP_DEFLATED) as z:
        for f in sorted(G.iterdir()):
            if f.name not in('index.html','config.xml','icon.png'): z.write(f,f.name)
        for f in sorted(K.iterdir()): z.write(f,f.name)
        z.writestr('index.html',page);z.writestr('start.js',start);z.writestr('wbudowana.js','window.WGT='+json.dumps(built,ensure_ascii=False)+';')
    print('Gotowe: Gry na kamere',V)
