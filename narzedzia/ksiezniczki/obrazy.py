import glob,json,base64,io,os,sys
import numpy as np
from PIL import Image, ImageFilter
OUT='/home/claude/aditv/kamera/obrazy/'; os.makedirs(OUT,exist_ok=True); poz={};mini={};WER='1'
L=sorted(glob.glob('r/[swkn]_*.png')); L=[p for p in L if 'log' not in p]
sk=Image.open('r/n_skora.png').convert('RGBA'); cells=[]
B=Image.new('RGBA',sk.size,(0,0,0,0))
def sw(im,f,g=1):
    a=np.asarray(im).astype(float); a[...,:3]=255*np.clip(a[...,:3]/255*f,0,1)**g; return Image.fromarray(a.astype('uint8'))
for p in L:
    n=os.path.basename(p)[:-4]; im=Image.open(p).convert('RGBA')
    if n[0]=='w':
        im=sw(im,1.35,.9); a=im.getchannel('A').filter(ImageFilter.GaussianBlur(7)); s=Image.new('RGBA',im.size,(40,18,10,0)); s2=Image.new('L',im.size,0); s2.paste(a.point(lambda v:int(v*.42)),(0,7)); s.putalpha(s2); s.alpha_composite(im); raw=im; im=s
    if n[0]=='n': im=sw(im,1.25,.8)
    bb=im.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); c=im.crop(bb); c.save(OUT+n+'.webp',quality=86 if n[0]!='n' else 80,alpha_quality=90,method=6); poz[n]=[bb[0],bb[1],c.width,c.height]
    if n[0]!='n':
        R={'s':(-25,190,865,1080),'w':(75,0,735,660),'k':(255,-10,555,290)}[n[0]]; t=Image.new('RGBA',im.size,(0,0,0,0))
        if n[0]=='w': 
            h=np.asarray(sk).copy(); h[...,:3]=(h[...,:3]*[1,.84,.74]).astype('uint8'); h=Image.fromarray(h); h=h.crop((0,0,810,520)); t.paste(h,(0,0))
            m=np.asarray(raw).astype(float); m[...,:3]*=np.array([.62,.40,.28]); raw=Image.fromarray(m.astype('uint8')); t.alpha_composite(raw)
        else: t.alpha_composite(im)
        cells.append((n,t.crop(R).resize((168,168),Image.LANCZOS)))
K=8; H=(len(cells)+K-1)//K; S=Image.new('RGBA',(K*168,H*168),(0,0,0,0))
for i,(n,c) in enumerate(cells): S.paste(c,(i%K*168,i//K*168)); mini[n]=[i%K,i//K,K,H]
S.save(OUT+'mini.webp',quality=84,method=6)
# ikona do menu
I=Image.new('RGBA',sk.size,(0,0,0,0)); h=np.asarray(sk).copy(); h[...,:3]=(h[...,:3]*[1,.84,.74]).astype('uint8'); h=Image.fromarray(h); I.alpha_composite(h)
for n in('s_zimowa','w_fale','k_szafir'):
    if os.path.exists(f'r/{n}.png'):
        x=Image.open(f'r/{n}.png').convert('RGBA')
        if n[0]=='w': m=np.asarray(x).astype(float); m[...,:3]*=np.array([.72,.47,.33]); x=Image.fromarray(m.astype('uint8'))
        I.alpha_composite(x)
from PIL import ImageDraw
d=ImageDraw.Draw(I)  # usmiech
for q in(-1,1): d.arc((405+q*38-17,232,405+q*38+17,262),200,340,fill=(70,45,45,255),width=6); d.ellipse((405+q*62-16,272,405+q*62+16,296),fill=(240,130,140,110))
d.arc((380,272,430,310),25,155,fill=(190,70,95,255),width=6)
I=I.crop((105,0,705,600)).resize((232,232),Image.LANCZOS); b=io.BytesIO(); I.save(b,'WEBP',quality=80,method=6); I.save('ikona.png')
json.dump(dict(poz=poz,mini=mini,wer=WER,ikona=base64.b64encode(b.getvalue()).decode()),open('/home/claude/kam/poz.json','w'))
print(len(poz),sum(os.path.getsize(OUT+f) for f in os.listdir(OUT))//1024,'KB')
