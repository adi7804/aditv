# haft: maska PNG (bialy = nic) z platkow sniegu i zawijasow, symetryczna
import numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
import sys
def spir(cx,cy,r,a0,turn,d,n=60):
    P=[]
    for i in range(n+1):
        t=i/n; rr=r*(1-t*.86); a=a0+d*turn*2*math.pi*t
        P.append((cx+rr*math.cos(a),cy+rr*math.sin(a)))
    return P
class H:
    def __init__(s,w,h): s.w,s.h=w,h; s.im=Image.new('L',(w,h),0); s.d=ImageDraw.Draw(s.im); s.per=[]
    def line(s,P,w0,w1):
        n=len(P)
        for i,(x,y) in enumerate(P):
            w=w0+(w1-w0)*i/(n-1); 
            if i:
                x0,y0=P[i-1]; k=max(1,int(math.hypot(x-x0,y-y0)/max(1,w*.3)))
                for j in range(k):
                    u=j/k; a=x0+(x-x0)*u; b=y0+(y-y0)*u; s.d.ellipse((a-w,b-w,a+w,b+w),fill=255)
    def leaf(s,x,y,a,L,W):
        P=[]
        for i in range(13):
            t=i/12; P.append((t*L, W*math.sin(math.pi*t**.8)))
        Q=P+[(p,-q) for p,q in P[::-1]]
        s.d.polygon([(x+p*math.cos(a)-q*math.sin(a),y+p*math.sin(a)+q*math.cos(a)) for p,q in Q],fill=255)
        s.d.line([(x+L*.15*math.cos(a),y+L*.15*math.sin(a)),(x+L*.85*math.cos(a),y+L*.85*math.sin(a))],fill=60,width=max(1,int(W*.22)))
    def flake(s,x,y,r,w):
        for k in range(6):
            a=math.pi/6+k*math.pi/3; e=(x+r*math.cos(a),y+r*math.sin(a)); s.line([(x,y),e],w,w*.7)
            for f,l in((.38,.3),(.62,.26),(.82,.15)):
                bx,by=x+r*f*math.cos(a),y+r*f*math.sin(a)
                for g in(-1,1): s.line([(bx,by),(bx+r*l*math.cos(a+g*math.pi/3),by+r*l*math.sin(a+g*math.pi/3))],w*.75,w*.5)
            s.d.ellipse((e[0]-w*1.7,e[1]-w*1.7,e[0]+w*1.7,e[1]+w*1.7),fill=255)
        s.per.append((x,y,r*.13))
    def scroll(s,x,y,r,a,d,w):
        P=spir(x,y,r,a,1.35,d); s.line(P,w,w*.55)
        for i in(4,12,20,28):
            px,py=P[i]; qx,qy=P[i+1]; t=math.atan2(qy-py,qx-px)
            s.leaf(px,py,t-d*1.0,r*.5,r*.11)
        s.d.ellipse((P[-1][0]-w*2.2,P[-1][1]-w*2.2,P[-1][0]+w*2.2,P[-1][1]+w*2.2),fill=255); s.per.append((P[-1][0],P[-1][1],w*2))
    def mirror(s):
        a=np.array(s.im); m=np.maximum(a,a[:,::-1]); s.im=Image.fromarray(m); s.per+= [(s.w-x,y,r) for x,y,r in s.per if abs(x-s.w/2)>4]
    def save(s,f): s.im.filter(ImageFilter.GaussianBlur(1.2)).save(f)
# stanik: u 0..1 wokol, srodek przodu = .5
def stanik():
    h=H(4096,2048); c=2048; 
    for i,y in enumerate((430,830,1230,1600)):
        r=150-i*22; h.flake(c,y,r*1.05,9)
        h.scroll(c-235+i*16,y+150,105-i*8,0.3,-1,9); h.scroll(c-300+i*25,y-60,88-i*8,-.4,1,8)
        h.leaf(c-60,y+215,math.pi*.5+.5,90,20)
    for s_ in range(7):
        x=c-520-s_*230; h.flake(x,520+(s_%2)*420,62,5); h.flake(x+110,1180+(s_%2)*330,42,4)
    for y0 in range(120,2000,30):
        x=c-430+70*math.sin(y0/2048*3)+y0*.09; h.d.ellipse((x-8,y0-8,x+8,y0+8),fill=255)
    h.mirror(); h.save('stanik.png'); return h.per
# spodnica: powtarzalny pas dolem + platki rzadziej ku gorze
def spodnica():
    h=H(8192,3072); rng=np.random.default_rng(4); N=14; st=8192/N
    for k in range(N):
        x=(k+.5)*st; y=1500
        h.flake(x,y,175,10)
        for g in(-1,1):
            h.scroll(x+g*190,y+190,110,math.pi/2-g*1.2,g,9); h.scroll(x+g*150,y-205,82,-math.pi/2+g*.9,-g,8)
        h.leaf(x,y-200,-math.pi/2,150,30); h.leaf(x,y+200,math.pi/2,150,30)
        h.flake(x+st/2,y-470,95,7); h.flake(x,y-760,62,5); h.flake(x+st/2,y-1000,45,4)
        for j in range(5): h.flake(x+rng.uniform(-st/2,st/2),y-rng.uniform(600,1400),rng.uniform(16,28),2.6)
    for X in range(0,8192,34): h.d.ellipse((X-7,1900-7,X+7,1900+7),fill=255); h.d.ellipse((X-7,1960-7,X+7,1960+7),fill=255)
    h.save('spodnica.png'); return h.per
def peleryna():
    h=H(4096,4096); rng=np.random.default_rng(9)
    for j in range(9):
        for i in range(9): h.flake((i+.5*(j%2)+.25)*455,(j+.5)*455,70 if (i+j)%2 else 46,4.5)
    h.save('peleryna.png'); return h.per
if __name__=='__main__':
    import json; json.dump({'st':stanik(),'sp':spodnica(),'pe':peleryna()},open('perly.json','w'))
