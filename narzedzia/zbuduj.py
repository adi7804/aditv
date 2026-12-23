"""Buduje tv/aktualizacja.json (pobiera ja telewizor), AdiTV.wgt (instalacja) i podglad.html.
Uruchom: python narzedzia/zbuduj.py   (wystarczy sam Python 3)"""
import json,pathlib,re,zipfile
R=pathlib.Path(__file__).resolve().parent.parent;A=R/'app'
r=lambda f:(A/f).read_text(encoding='utf-8')
def w(p,t): p.parent.mkdir(exist_ok=True);p.write_bytes(t.encode('utf-8'))
V=re.search(r'<widget[^>]* version="(\d+\.\d+\.\d+)"',r('config.xml')).group(1)
w(A/'wersja.js',"window.ADITV_WGT='%s';\n"%V)
h=r('index.html')
body=re.search(r'<body>(.*?)<script',h,re.S).group(1).strip()
shell=int(re.search(r'SHELL=(\d+)',r('start.js')).group(1))
# demo-art.js zostaje tylko w .wgt (4 MB)
w(R/'tv'/'aktualizacja.json',json.dumps({'v':V,'shell':shell,'css':r('style.css'),'js':r('demo.js')+'\n'+r('app.js'),'body':body},ensure_ascii=False))
with zipfile.ZipFile(R/'AdiTV.wgt','w',zipfile.ZIP_DEFLATED) as z:
    for f in sorted(A.rglob('*')):
        if f.is_file(): z.write(f,f.relative_to(A).as_posix())
js=''.join('<script>'+r(f)+'</script>' for f in('demo-art.js','demo.js','app.js'))
w(R/'podglad.html','<!DOCTYPE html>\n<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Adi TV</title><style>'+r('style.css')+'</style></head><body>'+body+'<script>window.ADITV_PREVIEW=true</script>'+js+'</body></html>')
import zbuduj_telefon;zbuduj_telefon.zbuduj()
print('Gotowe: wersja',V)
