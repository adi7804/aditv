"""Sklada iphone/www z plikow app/ (wspolnych z telewizorem) i iphone/most.
Aplikacje .ipa buduje GitHub: .github/workflows/iphone.yml"""
import pathlib,re,shutil
R=pathlib.Path(__file__).resolve().parent.parent;A=R/'app';W=R/'iphone'/'www'
shutil.rmtree(W,ignore_errors=True);W.mkdir(parents=True)
for f in('style.css','app.js','demo.js','demo-art.js','start.js'): shutil.copy(A/f,W/f)
for f in('most.js','iphone.css'): shutil.copy(R/'iphone'/'most'/f,W/f)
V=re.search(r'<widget[^>]* version="(\d+\.\d+\.\d+)"',(A/'config.xml').read_text(encoding='utf-8')).group(1)
(W/'wersja.js').write_text("window.ADITV_WGT='%s';\n"%V,encoding='utf-8')
h=(A/'index.html').read_text(encoding='utf-8')
def sub(a,b):
    global h
    assert h.count(a)==1,a
    h=h.replace(a,b)
sub('<script src="$WEBAPIS/webapis/webapis.js"></script>','')
sub('content="width=device-width,initial-scale=1"','content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"')
sub('<link rel="stylesheet" href="style.css">','<link rel="stylesheet" href="style.css"><style>'+(W/'iphone.css').read_text(encoding='utf-8')+'</style>')
(W/'index.html').write_text(h,encoding='utf-8')
print(V)
