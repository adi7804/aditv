"""Buduje telefon/index.html (Adi TV na iPhone'a i iPada) z app/index.html. Uruchamia go tez zbuduj.py."""
import hashlib,pathlib,re
R=pathlib.Path(__file__).resolve().parent.parent;T=R/'telefon'
def zbuduj():
    h=(R/'app'/'index.html').read_text(encoding='utf-8');body=re.search(r'<body>(.*?)<script',h,re.S).group(1).strip()
    w=re.search(r'<widget[^>]*\sversion="([^"]+)"',(R/'app'/'config.xml').read_text(encoding='utf-8')).group(1)
    # znacznik tresci w adresie, zeby telefon nie trzymal starego pliku
    u=lambda p:'%s?%s'%(p,hashlib.sha256((T/p).resolve().read_bytes()).hexdigest()[:8])
    s=''.join('<script src="%s"></script>'%u(p) for p in('../app/wersja.js','most.js','../app/demo-art.js','../app/demo.js','../app/app.js'))
    (T/'index.html').write_bytes(('<!DOCTYPE html>\n<html lang="pl" data-w="%s"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><meta http-equiv="Content-Security-Policy" content="upgrade-insecure-requests"><meta name="referrer" content="no-referrer"><meta name="robots" content="noindex"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Adi TV"><meta name="theme-color" content="#0d0d0f"><title>Adi TV</title><link rel="manifest" href="manifest.json"><link rel="apple-touch-icon" href="ikona.png"><link rel="stylesheet" href="%s"><link rel="stylesheet" href="%s"></head><body>\n%s\n%s</body></html>\n'%(w,u('../app/style.css'),u('telefon.css'),body,s)).encode('utf-8'))
if __name__=='__main__': zbuduj();print('Gotowe: telefon/index.html')
