import numpy as np,cv2,sys,json,base64
from PIL import Image,ImageDraw,ImageFont
F=np.float32
def noise(w,h,fx,fy,o,rng):
    a=np.zeros((h,w),F);k=1.;t=0
    for i in range(o):
        n=rng.random((max(2,int(fy*2**i)+2),max(2,int(fx*2**i)+2))).astype(F)
        a+=k*cv2.resize(n,(w,h),interpolation=cv2.INTER_CUBIC);t+=k;k*=.52
    return a/t
def C(h): return np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],F)
def sm(a,b,x): x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def mix(a,b,m): return a+(b-a)*m[...,None]
# paleta: zenit, horyzont, swiatlo, cien
G={'teal':('#071a22','#5f8f92','#ffcf9a','#02070a'),'amber':('#1d0f12','#b5653a','#ffd9a0','#080405'),'blue':('#050b1c','#40618f','#dfe9ff','#01030a'),'red':('#14060a','#8c2a26','#ffb48a','#050203'),'grey':('#14181d','#8a939a','#fff4e2','#040506'),'green':('#081512','#5d7d62','#f7efc0','#020605'),'violet':('#0c0a1f','#6a4a80','#ffc6cf','#040310')}
def scene(kind,g,w,h,seed,fx=.5):
    r=np.random.default_rng(seed);z,ho,li,sh=[C(c) for c in G[g]]
    Y,X=np.mgrid[0:h,0:w].astype(F);y=Y/h;asp=w/h;x=X/h
    cx=fx*asp
    def sky(hz,cl=.55,sun=.16,sy=None):
        sy=hz-.12 if sy is None else sy
        im=mix(np.broadcast_to(z,(h,w,3)).copy(),ho,sm(-.05,hz,y)**1.4)
        d=np.hypot(x-cx,(y-sy)*1.15)
        im+=li*(np.exp(-d*5.5)*.75)[...,None]
        n=noise(w,h,3*asp,9,6,r);n2=noise(w,h,2*asp,5,5,r);c=sm(.48,.68,n*.6+n2*.4)*cl
        lit=np.exp(-d*2.6)
        im=mix(im,z*.55,c*.75);im+=li*(c*lit*.55*sm(.45,.7,n))[...,None]
        return im,d
    def ridge(base,amp,f,rough=6):
        n=noise(w,2,f*asp,1,rough,r)[0]
        return base-amp*(n-.35)*2
    if kind=='space':
        im=np.zeros((h,w,3),F)+sh
        nb=sm(.45,.8,noise(w,h,2*asp,2,6,r));im+=(ho*.35)*nb[...,None]+z*.6
        s=r.random((h,w));im+=((s>.9985)*r.random((h,w))**2)[...,None].astype(F);im+=cv2.GaussianBlur(((s>.99985)*3.).astype(F),(0,0),1.6)[...,None]
        R=.44;px=cx;py=.60 if asp<1 else .56
        dx=(x-px)/R;dy=(y-py)/R;rr=np.hypot(dx,dy);nz=np.sqrt(np.clip(1-rr*rr,0,1))
        t=noise(w,h,2*asp,11,6,r)*.65+noise(w,h,9*asp,9,4,r)*.35
        L=np.clip(dx*-.62+dy*-.55+nz*.32,0,1)
        su=mix(np.broadcast_to(ho*.8,(h,w,3)),li,sm(.35,.68,t))
        pl=su*(L**.8*1.15)[...,None]
        im=mix(im,pl+sh*.5,1-sm(.992,1.004,rr))
        rim=np.exp(-np.abs(rr-1)*22)*np.clip(-.65*dx-.6*dy+.15,0,1)
        im+=li*(rim*.9)[...,None]
    elif kind=='sea':
        hz=.58;im,d=sky(hz,.8);
        m=y>hz;dep=np.clip((y-hz)/(1-hz),0,1)
        u=(x-cx)/(dep*1.6+.12);v=1/(dep+.07)
        wv=noise(w,h,13*asp,95,3,r)*.6+noise(w,h,34*asp,170,2,r)*.4
        ref=cv2.flip(im,0);sh_=int((2*hz-1)*h);ref=np.roll(ref,sh_,0)
        ref=cv2.GaussianBlur(ref,(0,0),h*.012)
        wa=ref*(.28+.35*(1-dep))[...,None]+z*.25
        gl=np.exp(-np.abs(x-cx)/(.05+dep*.22))*sm(.5,.66,wv+.05*(1-dep))
        wa+=li*(gl*.95)[...,None]+ho*(sm(.54,.7,wv)*.14)[...,None]
        im=np.where(m[...,None],wa,im);im=mix(im,ho*.9+li*.12,np.exp(-np.abs(y-hz)*26)*.55)
        # klif z latarnia
        lx=cx+.27*min(asp,1.35);e=ridge(.60,.05,3);xx=x[0];cl=e-.17*np.exp(-((xx-lx)/.15)**2)+.0
        cl=cl+.6*sm(.17,.36,lx-xx)**1.5;im=mix(im,sh*1.2,sm(-.002,.002,y-cl))
        ty=float(cl[int(np.argmin(np.abs(xx-lx)))]);tw=.011-.004*np.clip((ty-y)/.15,0,1)
        im=mix(im,sh,((np.abs(x-lx)<tw)&(y<ty+.02)&(y>ty-.15)).astype(F))
        ld=np.hypot(x-lx,y-(ty-.158));im+=C('#ffe2b0')*(np.exp(-ld*34)*1.5+np.exp(-ld*7)*.22)[...,None]
    elif kind=='city':
        im,d=sky(.62,.5);hz=.70
        for k,(b,mh,fog) in enumerate([(.70,.26,.62),(.71,.36,.34),(.72,.46,.06)]):
            sil=np.full(w,b,F);p=0
            win=np.zeros((h,w),F)
            while p<w:
                bw=int(h*r.uniform(.035,.085));c=abs((p+bw/2)/h-cx)/asp
                ht=mh*r.uniform(.3,1)*(.35+1.3*c if k==2 else .8);t=b-ht;sil[p:p+bw]=t
                sx=max(3,int(h*.0085));sy=max(4,int(h*.0125))
                for yy in range(int(t*h)+sy,int(b*h),sy):
                    for xx in range(p+3,min(w,p+bw)-3,sx):
                        if r.random()<(.16 if k<2 else .24): win[yy:yy+max(1,sy//2),xx:xx+max(1,sx//2)]=r.uniform(.3,1)
                p+=bw+int(r.integers(0,3))
            m=sm(-.001,.001,y-sil[None,:]);im=mix(im,sh*(1-fog)+(ho*.8+z*.4)*fog,m)
            im+=C('#ffc27a')*(win*m*(.35+.4*(k==2)))[...,None]
            im=mix(im,ho+li*.1,m*sm(.45,.72,y)*.22)
        im+=cv2.GaussianBlur(np.clip(im-.55,0,1),(0,0),h*.012)*1.1
        fl=np.roll(cv2.flip(im,0),int((2*hz-1)*h),0);wv=noise(w,h,12*asp,70,3,r)
        fl=cv2.blur(fl,(3,int(h*.05)|1));im=np.where((y>hz)[...,None],fl*(.35+.7*sm(.4,.7,wv))[...,None]*.9,im)
        # sylwetka
        im=man(im,x,y,cx,.86,.17,sh*.4)
    elif kind=='wood':
        im,d=sky(.75,.2,sy=.42);im=im*.75+ho*.22+li*(np.exp(-d*3)*.25)[...,None]
        for k in range(5):
            f=1-k/4;m=np.zeros((h,w),F);n=[34,24,15,9,5][k];wd=[.006,.010,.017,.029,.052][k]
            for i in range(int(n*asp)):
                px=r.random()*asp
                if k>2 and abs(px-cx)<.17: continue
                ww=wd*r.uniform(.6,1.25);le=r.uniform(-.03,.03);bend=cv2.resize(r.random((6,1)).astype(F),(1,h),interpolation=cv2.INTER_CUBIC)*ww*.5
                q=np.abs(x-(px+le*y+bend));m=np.maximum(m,1-sm(ww*.45*(1+.5*sm(.7,1,y))-.0015,ww*.45*(1+.5*sm(.7,1,y))+.0015,q))
            br=sm(.56,.64,noise(w,h,16*asp,16,5,r)+.12-.75*np.maximum(0,y-.08))*(.9 if k>0 else .5);m=np.maximum(m,br)
            col=sh*(1-f*.8)+(ho*.75+li*.08)*f*.8;im=mix(im,col,m)
            gr=ridge(.80+.045*k,.03,5);im=mix(im,col*.9,sm(-.004,.004,y-gr[None,:]))
            im=mix(im,ho*.9+li*.18,sm(.35,.85,y)*noise(w,h,3*asp,5,4,r)*(.34*f))
        a=np.arctan2(x-cx,y+.25);ry=noise(w,2,1,1,1,r);rn=np.interp(a.ravel(),np.linspace(-1.2,1.2,90),cv2.GaussianBlur(r.random((1,90)).astype(F),(0,0),1.2)[0]).reshape(h,w)
        im+=li*(sm(.5,.8,rn)*np.exp(-d*2.2)*.38)[...,None];im=man(im,x,y,cx,.875,.13,sh*.6)
    else:
        im,d=sky(.62,.7,sy=.36)
        for k in range(5):
            f=1-k/4;b=[.50,.58,.68,.80,.95][k];am=[.30,.27,.22,.18,.12][k]
            e=ridge(b,am,[2.2,2.6,2.4,2,1.6][k],8);m=sm(-.0015,.0015,y-e[None,:])
            n=noise(w,h,7*asp,7,7,r);gx=cv2.Sobel(n,cv2.CV_32F,1,0,ksize=5)*w/90;gy=cv2.Sobel(n,cv2.CV_32F,0,1,ksize=5)*h/160
            s=np.clip(.45+(gx*(1 if fx>.5 else -1)-gy)*.35,0,1);snow=sm(.35,.62,s)*np.clip(1-(y-e[None,:])/(.26),0,1)
            col=sh*1.5+z*.35;tex=np.broadcast_to(col,(h,w,3))+(ho*.55+li*.32)*(snow*(.75 if k<4 else .12))[...,None]
            tex=mix(tex,ho*.85+li*.14,np.full((h,w),f*.62,F)+sm(0,.24,y-e[None,:])*.32*(k<4));im=mix(im,np.clip(tex,0,1.2),m)
            if k==4: last=e
        px=cx;im=man(im,x,y,px,float(last[min(w-1,int(px*h))])+.008,.085,sh*.6)
    v=np.hypot((x/asp-.5)*1.15,(y-.5)*1.05);im=im*(1-.62*sm(.3,.85,v))[...,None]
    im=im*1.12/(1+im*.28);im=np.clip(im,0,1);im=im*.86+.14*im*im*(3-2*im)
    im+=r.normal(0,.010,(h,w,1)).astype(F)
    return (np.clip(im,0,1)*255).astype(np.uint8)
def man(im,x,y,px,fy,s,c):
    def el(cx,cy,a,b): return np.hypot((x-px-cx*s)/(a*s),(y-fy+cy*s)/(b*s))-1
    d=el(0,.91,.062,.085);d=np.minimum(d,el(0,.62,.125,.235));d=np.minimum(d,el(0,.44,.105,.17))
    for q in(-1,1):
        d=np.minimum(d,el(q*.055,.2,.052,.24));d=np.minimum(d,el(q*.125,.56,.035,.2))
    return mix(im,c,1-sm(-.03,.09,d))
FD='/usr/share/fonts/truetype/google-fonts/ofl/'

V=[('Ostatni prom na Hel','sea','teal'),('Orbita 9','space','blue'),('Zima w Dolinie','peak','violet'),('Nocna zmiana','city','violet'),('Szlak bez mapy','peak','blue'),('Las, który pamięta','wood','green'),('Sygnał z Tytana','space','amber'),('Wyprawa Kapitana','sea','amber'),('Dach świata','peak','amber'),('Neonowa ulica','city','red'),('Niedźwiedzia puszcza','wood','amber'),('Cisza w Bieszczadach','wood','grey'),('Przylądek burz','sea','grey'),('Jutro o piątej','city','amber'),('Grań','peak','grey'),('Mała astronautka','space','violet')]
S=[('Komisariat Port','sea','blue'),('Kolonia','space','red'),('Wieżowiec','city','teal'),('Leśni','wood','teal'),('Polana','wood','violet'),('Schronisko','peak','teal'),('Kod czerwony','city','red'),('Latarnicy','sea','violet'),('Zaginiony szlak','peak','red'),('Misja Mars','space','teal')]
FN=[(FD+'anton/Anton-Regular.ttf',0),('/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf',4),('/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf',1),(FD+'archivoblack/ArchivoBlack-Regular.ttf',0),('/usr/share/fonts/opentype/inter/InterDisplay-Light.otf',7)]
def title(im,t,k):
    W,H=im.size;d=ImageDraw.Draw(im);fp,sp=FN[k%5];t=t.upper()
    wd=t.split();L=[];
    for w in wd:
        if L and (len(L[-1])<=3 or len(w)<=1 or len(L[-1])+len(w)<8):L[-1]+=' '+w
        else:L.append(w)
    s=96 if k%5==0 else 66
    while True:
        f=ImageFont.truetype(fp,s)
        ws=[sum(f.getlength(c)+sp for c in l)-sp for l in L]
        if max(ws)<W*.84:break
        s-=2
    lh=s*(1.16 if k%5==0 else 1.1);y=H*.95-lh*len(L)
    sc=Image.new('L',(1,H));sc.putdata([int(200*max(0,(j/H-.5)/.5)**1.1) for j in range(H)]);im.paste((0,0,0),(0,0),sc.resize((W,H)))
    d=ImageDraw.Draw(im)
    for l,w in zip(L,ws):
        x=(W-w)/2
        for c in l:d.text((x,y),c,font=f,fill=(244,241,234));x+=f.getlength(c)+sp
        y+=lh
    return im
if __name__=='__main__':
    import io
    out={}
    for o,LL in((1,V),(40,S)):
        for i,(t,k,g) in enumerate(LL):
            n=o+i;p=title(Image.fromarray(scene(k,g,400,600,n*31+5)),t,n);b=Image.fromarray(scene(k,g,1280,720,n*31+5,.7))
            r=[]
            for im,q in((p,80),(b,76)):
                f=io.BytesIO();im.save(f,'JPEG',quality=q);r.append('data:image/jpeg;base64,'+base64.b64encode(f.getvalue()).decode())
            out[n]=r;p.save(f'art/{n}.png')
    open('../app/demo-art.js','w').write('var DEMO_ART='+json.dumps(out)+';')
    W=Image.new('RGB',(9*200,900))
    for i,n in enumerate(out):W.paste(Image.open(f'art/{n}.png').resize((200,300)),((i%9)*200,i//9*300))
    W.save('art/t.jpg')
