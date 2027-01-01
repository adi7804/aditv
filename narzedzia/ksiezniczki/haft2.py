import json, math, numpy as np
from haft import H
def obr(P,a,x,y): c,s=math.cos(a),math.sin(a); return [(x+p*c-q*s,y+p*s+q*c) for p,q in P]
def platek(h,x,y,r): h.flake(x,y,r,r*.06+1.5)
def gwiazda(h,x,y,r):
    n=8
    P=[(r*(1 if i%4==0 else .62 if i%2==0 else .22)*math.sin(i*math.pi/n),-r*(1 if i%4==0 else .62 if i%2==0 else .22)*math.cos(i*math.pi/n)) for i in range(2*n)]
    h.d.polygon([(x+a,y+b) for a,b in P],fill=255); h.d.ellipse((x-r*.16,y-r*.16,x+r*.16,y+r*.16),fill=70); h.per.append((x,y,r*.13))
def kwiat(h,x,y,r):
    for k in range(5): h.leaf(x+r*.1*math.cos(k*2*math.pi/5-1.57),y+r*.1*math.sin(k*2*math.pi/5-1.57),k*2*math.pi/5-math.pi/2,r*.92,r*.36)
    for k in range(5): h.leaf(x,y,k*2*math.pi/5-math.pi/2+.63,r*.62,r*.08)
    h.per.append((x,y,r*.16))
def lisc(h,x,y,r):
    for a,l in((-90,1),(-35,.8),(-145,.8),(15,.55),(165,.55)): h.leaf(x,y+r*.35,math.radians(a),r*l*1.15,r*.22)
    h.line([(x,y+r*.35),(x,y+r)],r*.04+1,r*.03+1); h.per.append((x,y+r*.35,r*.1))
def motyl(h,x,y,r):
    for g in(-1,1):
        h.leaf(x+g*r*.06,y-r*.05,-math.pi/2+g*.95,r*1.05,r*.38); h.leaf(x+g*r*.06,y+r*.05,math.pi/2-g*.8,r*.75,r*.3)
        h.line([(x,y-r*.3),(x+g*r*.12,y-r*.55),(x+g*r*.28,y-r*.72)],r*.02+1,r*.02+1)
    h.leaf(x,y-r*.42,math.pi/2,r*.9,r*.07); h.per+= [(x-r*.5,y-r*.38,r*.09),(x+r*.5,y-r*.38,r*.09)]
def muszla(h,x,y,r):
    for k in range(-3,4): h.leaf(x,y+r*.6,-math.pi/2+k*.27,r*(1.5-.07*k*k),r*.15)
    h.d.ellipse((x-r*.28,y+r*.5,x+r*.28,y+r*.78),fill=255); h.per.append((x,y+r*.95,r*.14))
def slonce(h,x,y,r):
    for k in range(16): h.leaf(x+r*.4*math.cos(k*math.pi/8),y+r*.4*math.sin(k*math.pi/8),k*math.pi/8,r*(.62 if k%2 else .42),r*.08)
    h.d.ellipse((x-r*.36,y-r*.36,x+r*.36,y+r*.36),fill=255); h.d.ellipse((x-r*.24,y-r*.24,x+r*.24,y+r*.24),fill=80); h.per.append((x,y,r*.18))
def pioro(h,x,y,r):
    for k in range(9):
        for g in(-1,1): h.leaf(x,y+r*(1-k*.14),-math.pi/2+g*(.85-k*.05),r*(.75-.03*k),r*.05)
    for a,c in((.42,255),(.31,30),(.2,255)): h.d.ellipse((x-r*a*.8,y-r*.45-r*a,x+r*a*.8,y-r*.45+r*a),fill=c)
    h.per.append((x,y-r*.45,r*.13))
def serce(h,x,y,r):
    P=[(16*math.sin(t)**3,-(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in np.linspace(0,6.283,60)]
    h.d.polygon([(x+a*r/17,y+b*r/17) for a,b in P],fill=255); h.d.polygon([(x+a*r/25,y+b*r/25) for a,b in P],fill=40); kwiat(h,x,y,r*.3)
MO=dict(platek=platek,gwiazda=gwiazda,kwiat=kwiat,lisc=lisc,motyl=motyl,muszla=muszla,slonce=slonce,pioro=pioro,serce=serce)
def stanik(mo,mm):
    h=H(4096,2048); c=2048; f=MO[mo]; g=MO[mm]
    for i,y in enumerate((430,830,1230,1600)):
        r=150-i*22; f(h,c,y,r); h.scroll(c-235+i*16,y+150,105-i*8,.3,-1,9); h.scroll(c-300+i*25,y-60,88-i*8,-.4,1,8); h.leaf(c-60,y+215,math.pi*.5+.5,90,20)
    for s in range(7): x=c-520-s*230; g(h,x,520+(s%2)*420,58); g(h,x+110,1180+(s%2)*330,40)
    for y0 in range(120,2000,30): x=c-430+70*math.sin(y0/2048*3)+y0*.09; h.d.ellipse((x-8,y0-8,x+8,y0+8),fill=255)
    h.mirror(); h.save(f'st_{mo}.png'); return h.per
def spodnica(mo,mm):
    h=H(8192,3072); rng=np.random.default_rng(4); N=14; st=8192/N; f=MO[mo]; g_=MO[mm]
    for k in range(N):
        x=(k+.5)*st; y=1500; f(h,x,y,175)
        for g in(-1,1): h.scroll(x+g*190,y+190,110,math.pi/2-g*1.2,g,9); h.scroll(x+g*150,y-205,82,-math.pi/2+g*.9,-g,8)
        h.leaf(x,y-200,-math.pi/2,150,30); h.leaf(x,y+200,math.pi/2,150,30)
        g_(h,x+st/2,y-470,95); g_(h,x,y-760,62); g_(h,x+st/2,y-1000,45)
        for j in range(5): g_(h,x+rng.uniform(-st/2,st/2),y-rng.uniform(600,1400),rng.uniform(18,28))
    for X in range(0,8192,34): h.d.ellipse((X-7,1893,X+7,1907),fill=255); h.d.ellipse((X-7,1953,X+7,1967),fill=255)
    h.save(f'sp_{mo}.png'); return h.per
def peleryna(mo,mm):
    h=H(4096,4096)
    for j in range(9):
        for i in range(9): (MO[mo] if (i+j)%2 else MO[mm])(h,(i+.5*(j%2)+.25)*455,(j+.5)*455,70 if (i+j)%2 else 42)
    h.save(f'pe_{mo}.png')
def koronka():
    h=H(2048,512); n=16; w=2048/n
    from PIL import ImageDraw
    d=h.d
    for X in range(0,2048,16):
        for Y in range(0,400,16): d.ellipse((X+1,Y+1,X+15,Y+15),outline=200,width=3)
    for k in range(n):
        x=(k+.5)*w; d.pieslice((x-w*.5,330,x+w*.5,330+w*1.25),0,180,fill=255); d.ellipse((x-34,360,x+34,428),fill=0); kwiat(h,x,392,30); kwiat(h,x,220,52); h.leaf(x+w/2,300,-1.57,110,17)
        for a in np.linspace(.2,2.94,7): X,Y=x+w*.40*math.cos(a),330+w*.625+w*.50*math.sin(a)-4; d.ellipse((X-6,Y-6,X+6,Y+6),fill=0)
    d.rectangle((0,0,2048,26),fill=255); h.save('koronka.png')
if __name__=='__main__':
    O={}
    for a,b in(('platek','platek'),('gwiazda','gwiazda'),('kwiat','kwiat'),('lisc','lisc'),('motyl','kwiat'),('muszla','gwiazda'),('slonce','gwiazda'),('pioro','kwiat'),('serce','kwiat')):
        O[a]={'st':stanik(a,b),'sp':spodnica(a,b)}; peleryna(a,b)
    koronka(); json.dump(O,open('perly2.json','w'))
    from PIL import Image
    t=Image.new('L',(1500,1100))
    for i,a in enumerate(O): t.paste(Image.open(f'sp_{a}.png').crop((0,900,2000,2000)).resize((500,275)),(i%3*500,i//3*275))
    t.paste(Image.open('koronka.png').resize((1000,250)),(0,830)); t.save('h.png')
