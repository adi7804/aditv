"""Rysuje ikone Adi TV w warstwach, jakich wymaga tvOS. Uruchamiane przed budowaniem."""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageFont
K = pathlib.Path(__file__).parent / 'Zrodlo/Obrazy.xcassets'
CZ = next(p for p in ['/System/Library/Fonts/Supplemental/Arial Black.ttf', '/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'] if pathlib.Path(p).exists())
I = {'info': {'author': 'xcode', 'version': 1}}
def js(d, t): d.mkdir(parents=True, exist_ok=True); (d / 'Contents.json').write_text(json.dumps({**I, **t}))
def tlo(w, h): return Image.new('RGB', (w, h), (13, 13, 15))
def napis(w, h, skala=.74):
    o = Image.new('RGBA', (w, h)); d = ImageDraw.Draw(o); s = h
    cel = min(w * skala, h * 2.2)
    while True:
        f = ImageFont.truetype(CZ, s); a, b = d.textlength('ADI', f), d.textlength('TV', f); g = s * .1
        if a + b + g <= cel: break
        s = int(s * .96)
    x = (w - a - b - g) / 2
    d.text((x, h / 2), 'ADI', 'white', f, 'lm'); d.text((x + a + g, h / 2), 'TV', (217, 37, 47), f, 'lm')
    return o
def obraz(d, w, h, sk, rys):
    d.mkdir(parents=True, exist_ok=True); l = []
    for s in sk: n = f'{s}x.png'; rys(w * s, h * s).save(d / n); l.append({'idiom': 'tv', 'filename': n, 'scale': f'{s}x'})
    js(d, {'images': l})
def stos(d, w, h, sk):
    js(d, {'layers': [{'filename': 'Przod.imagestacklayer'}, {'filename': 'Tyl.imagestacklayer'}]})
    for n, r in (('Przod', napis), ('Tyl', tlo)):
        js(d / f'{n}.imagestacklayer', {}); obraz(d / f'{n}.imagestacklayer/Content.imageset', w, h, sk, r)
def calosc(w, h):
    o = tlo(w, h); n = napis(w, h, .5); o.paste(n, (0, 0), n); return o
B = K / 'Ikona.brandassets'
js(K, {})
js(B, {'assets': [
    {'idiom': 'tv', 'size': '1280x768', 'role': 'primary-app-icon', 'filename': 'Duza.imagestack'},
    {'idiom': 'tv', 'size': '400x240', 'role': 'primary-app-icon', 'filename': 'Mala.imagestack'},
    {'idiom': 'tv', 'size': '2320x720', 'role': 'top-shelf-image-wide', 'filename': 'Szeroka.imageset'},
    {'idiom': 'tv', 'size': '1920x720', 'role': 'top-shelf-image', 'filename': 'Polka.imageset'}]})
stos(B / 'Duza.imagestack', 1280, 768, [1]); stos(B / 'Mala.imagestack', 400, 240, [1, 2])
obraz(B / 'Szeroka.imageset', 2320, 720, [1, 2], calosc); obraz(B / 'Polka.imageset', 1920, 720, [1, 2], calosc)
