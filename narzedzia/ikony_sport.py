"""Wkleja ikony dyscyplin do app/style.css (miedzy znacznikami IKONY SPORT).
Zrodlo: wlasne modele 3D w narzedzia/ikony3d (Blender jako modul: pip install bpy scikit-image scipy).
1. skopiuj narzedzia/ikony3d do /tmp/ikony3d i uruchom tam: python podstawowe.py 320   oraz   python pozostale.py 320
2. python narzedzia/ikony_sport.py /tmp/ikony3d   (potrzebny Pillow)"""
import base64,io,pathlib,re,sys
from PIL import Image
S=160;out=[]
for p in sorted(pathlib.Path(sys.argv[1]).glob('b_*.png')):
    a=Image.open(p).convert('RGBA');a=a.crop(a.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox())
    n=int(max(a.size)*1.04);q=Image.new('RGBA',(n,n));q.paste(a,((n-a.width)//2,(n-a.height)//2));b=io.BytesIO()
    q.resize((S,S),Image.LANCZOS).save(b,'WEBP',quality=84,method=6)
    out.append('.si-%s{background-image:url(data:image/webp;base64,%s)}'%(p.stem[2:],base64.b64encode(b.getvalue()).decode()))
f=pathlib.Path(__file__).resolve().parent.parent/'app'/'style.css';c=f.read_text(encoding='utf-8')
a,z='/* IKONY SPORT: ikony_sport.py */','/* KONIEC IKON */'
c=re.sub(re.escape(a)+'.*?'+re.escape(z)+'\n','',c,flags=re.S).rstrip('\n')+'\n'
f.write_bytes((c+a+'\n'+'\n'.join(out)+'\n'+z+'\n').encode('utf-8'));print(len(out),'ikon,',len(''.join(out)),'znakow')
