import io,base64,json,glob,os,shutil
import numpy as np
from PIL import Image, ImageFilter
O={};b64=lambda im,q=78:(lambda b:(im.save(b,'WEBP',quality=q,method=6),base64.b64encode(b.getvalue()).decode())[1])(io.BytesIO())
E=lambda c,s:Image.open(f'dl/package/assets/{c}.webp').convert('RGBA').resize((s,s),Image.LANCZOS)
for n,c,s in(('nuty','1f3b6',176),('dlon','270b',176),('strzalka','2b07-fe0f',140),('glosnik','1f50a',96),('p_taniec','1f483',96),('p_fajer','1f386',96),('p_groove','1f3a7',96),('p_funk','1f3b8',96),('p_wakacje','1f334',96),('p_ukulele','1fa95',96),('p_indie','1f418',96),('p_slonce','1f31e',96)): O[n]=b64(E(c,s),72)
S='../suknie/d2/'
for k,p in(('krolik','gora-5'),('mis','prawo-5'),('kotka','boki-5')):
    im=Image.open(f'{S}{k}-{p}.png').convert('RGBA');im=im.crop(im.getbbox());s=max(im.size);q=Image.new('RGBA',(s,s));q.paste(im,((s-im.width)//2,(s-im.height)//2));O['t_'+k]=b64(q.resize((200,200),Image.LANCZOS))
json.dump(O,open('ikony_t.json','w'))
T='/home/claude/aditv/kamera/obrazy/'
for f in glob.glob(T+'t_*'):os.remove(f)
tot=0
for k in('krolik','mis','kotka'):
    for p in('gora','prawo','lewo','boki','klask','dol','skok','luz'):
        n=8 if p=='luz' else 6;W=None
        for i in range(n):
            a=Image.open(f'{S}{k}-{p}-{i}.png').convert('RGBA')
            m=a.getchannel('A').point(lambda v:255 if v>90 else 0).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.3));o=Image.new('RGBA',a.size,(255,255,255,0));o.putalpha(m);o.alpha_composite(a)   # biala obwodka
            o=o.resize((round(a.width*400/a.height),400),Image.LANCZOS)
            if W is None:W=Image.new('RGBA',(o.width*n,400))
            W.paste(o,(i*o.width,0))
        f=f'{T}r_{k}_{p}.webp';W.save(f,quality=82,alpha_quality=88,method=6);tot+=os.path.getsize(f)
print('paski',tot//1024,'KB',W.size)
for f in glob.glob('../muz/m_*.mp3'):
    if os.path.basename(f)[2:-4] in json.load(open('../muz/muz.json')):shutil.copy(f,T)
shutil.copy('../glos/glos.mp3',T)
