from lib import *
from skimage.measure import marching_cubes
def grid(b,n):
    b=np.array(b,float);h=(b[1]-b[0]).max()/n;ax=[np.arange(b[0][i],b[1][i]+h,h) for i in range(3)];return np.stack(np.meshgrid(*ax,indexing='ij'),-1),b[0],h
def iso(fn,b,m,n=150,colf=None):
    P,o,h=grid(b,n);v,f,_,_=marching_cubes(fn(P),0,spacing=(h,)*3);v=v+o;ob=mesh(v,f[:,::-1],m,col=None if colf is None else colf(v))
    s=ob.modifiers.new('s','CORRECTIVE_SMOOTH');s.iterations=6;s.use_only_smooth=True;return ob
L=lambda q:np.linalg.norm(q,axis=-1)
def ell(P,c,r):
    r=np.array(r,float);q=(P-np.array(c))/r;k=L(q);k2=L(q/r)+1e-9;return k*(k-1)/k2
def cap(P,a,b,ra,rb=None):
    a,b=np.array(a,float),np.array(b,float);rb=ra if rb is None else rb;d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return L(P-a-t[...,None]*d)-(ra+(rb-ra)*t)
def su(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def rbox(P,c,s,r):
    q=np.abs(P-np.array(c))-np.array(s)/2+r;return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def pick(c,*rules):
    def f(v):
        o=np.tile(lin(c),(len(v),1))
        for test,k in rules:o[test(v)]=lin(k)
        return o
    return f
def lathe(pr,m,n=160,smooth=True):
    t=np.linspace(0,2*math.pi,n,endpoint=False);v=[(r*math.cos(a),r*math.sin(a),z) for r,z in pr for a in t];k=len(pr)
    return mesh(v,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)],m,smooth)
def spl(p,n=80):
    from scipy.interpolate import PchipInterpolator as I
    p=np.array(p,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];u=np.linspace(0,t[-1],n);return np.c_[tuple(I(t,p[:,i])(u) for i in range(p.shape[1]))]
steel=lambda r=.18:mat('st',lin('e3e7ec'),Metallic=.55,Roughness=r)
gold=lambda:mat('au',lin('f7bd35'),Metallic=.72,Roughness=.24)
def glove(sg=1,c='c4141c'):
    def f(P):
        P=P*np.array([sg,1,1]);d=su(ell(P,(0,0,.42),(.56,.46,.56)),ell(P,(.02,-.08,.05),(.52,.42,.5)),.18);d=su(d,cap(P,(0,0,-.2),(0,0,-.75),.36,.37),.14)
        th=cap(P,(-.45,-.22,-.05),(-.42,-.36,.42),.19,.17);d=su(d,th,.05);d=np.maximum(d,-(P[...,2]+.98))
        d=d+.018*np.exp(-((P[...,2]+.42)/.018)**2)+.014*np.exp(-((P[...,2]-.22+.25*P[...,0]**2)/.018)**2)*(P[...,1]<0)
        return d
    return iso(f,[(-.85,-.75,-1.15),(.85,.65,1.1)],mat(attr='col',Roughness=.27,Coat_Weight=.7,Coat_Roughness=.12,bump=('n',14,.06)),170,pick(c,(lambda v:v[:,2]<-.43,'f2f0ea'),(lambda v:v[:,2]<-.86,c)))
def walki():
    a=glove(1);rot(a,(0,-16,12),(-.52,-.25,.02),.98);b=glove(-1);rot(b,(0,18,-20),(.55,.3,.0),.98)
def handball():
    p,f=sphere();o=soccer();me=o.data;c=np.empty(len(me.vertices)*4,'f');me.color_attributes['col'].data.foreach_get('color',c);c=c.reshape(-1,4);l=c[:,:3].mean(1);d=l<.08
    k=(l/.9)[:,None];c[:,:3]=np.where(d[:,None],lin('f3c11c'),lin('1c56b8')*np.clip(k,.2,1.1));me.color_attributes['col'].data.foreach_set('color',c.ravel());rot(o,(12,20,8))
def prolate(a,colf,seamf,m):
    p,f=sphere();q=p.copy();x=p[:,0];q[:,0]=x*a;w=np.sqrt(1-np.abs(x)**2+1e-9);R=(1-np.abs(x)**2.0)**.62;q[:,1]=p[:,1]/w*R;q[:,2]=p[:,2]/w*R
    th=np.arctan2(p[:,2],p[:,1]);r,c=seamf(x,th);q[:,1:]*=r[:,None];return mesh(q,f,m,col=c)
def nfl():
    def s(x,t):
        d=np.minimum.reduce([np.abs(np.angle(np.exp(1j*(t-a)))) for a in(0,math.pi/2,math.pi,-math.pi/2)]);k=sm(d*np.sqrt(1-x*x+1e-9),.008,.03);c=lin('7a3a1c')*(.4+.6*k)[:,None];b=(np.abs(np.abs(x)-.66)<.055)&(t>-.0-10);c[b]=lin('f3f1ea');return 1-.018*(1-k),c
    o=[prolate(1.62,None,s,mat(attr='col',Roughness=.45,Coat_Weight=.15,bump=('v',38,.5)))];w=mat('w',lin('f6f4ec'),Roughness=.6);R=lambda x:(1-(abs(x)/1.62)**2)**.62
    o.append(tube([(x,0,R(x)+.012) for x in np.linspace(-.5,.5,20)],.028,w))
    for x in np.linspace(-.45,.45,8):o.append(tube([(x,.17*u,R(x)*math.cos(.17*u)+.03*(1-u*u)+.005) for u in np.linspace(-1,1,9)],.03,w))
    g=group(o);rot(g,(52,-28,14),(0,0,0),.8)
def rugby():
    def s(x,t):
        d=np.minimum.reduce([np.abs(np.angle(np.exp(1j*(t-a)))) for a in(0,math.pi/2,math.pi,-math.pi/2)]);k=sm(d*np.sqrt(1-x*x+1e-9),.006,.024);c=np.tile(lin('f4f3ee'),(len(x),1));c[np.abs(x)>.62]=lin('16803c');c[(np.abs(x)>.5)&(np.abs(x)<.56)]=lin('16803c');return 1-.014*(1-k),c*(.5+.5*k)[:,None]
    o=prolate(1.5,None,s,mat(attr='col',Roughness=.4,Coat_Weight=.2,bump=('v',50,.45)));rot(o,(30,-34,14),(0,0,0),.86)
def golf():
    p,f=sphere();i=np.arange(340)+.5;ph=np.arccos(1-2*i/340);t=math.pi*(1+5**.5)*i;D=np.c_[np.cos(t)*np.sin(ph),np.sin(t)*np.sin(ph),np.cos(ph)];from scipy.spatial import cKDTree as T
    d=T(D).query(p)[0];r=1-.03*(1-sm(d,0,.088));o=mesh(p*r[:,None],f,mat('g',lin('f7f7f5'),Roughness=.22,Coat_Weight=.8));rot(o,(10,20,0),(0,0,.32),.82)
    lathe(spl([(0,-.6),(.22,-.5),(.36,-.42),(.38,-.47),(.2,-.62),(.09,-.8),(.075,-1.3),(.0,-1.6)]),mat('t',lin('d8232b'),Roughness=.35,Coat_Weight=.5)).location=(0,0,.05)
def dart():
    n=400;m=200;r=np.linspace(0,1,m);t=np.linspace(0,2*math.pi,n,endpoint=False);v=[(a*math.sin(b),0,a*math.cos(b)) for a in r for b in t];T_=np.tile(t,m);Rr=np.repeat(r,n);s=(np.floor((T_+math.pi/20)/(math.pi/10)).astype(int)%20)%2
    c=np.where((s==0)[:,None],lin('17181b'),lin('ead9b0'));k=((Rr>.44)&(Rr<.50))|((Rr>.74)&(Rr<.80));c[k&(s==0)]=lin('c81f2a');c[k&(s==1)]=lin('128044');c[Rr>.80]=lin('17181b');c[Rr<.085]=lin('128044');c[Rr<.045]=lin('d3202b')
    o=[mesh(v,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(m-1) for j in range(n)],mat(attr='col',Roughness=.8,bump=('n',60,.2)),col=c)];st=steel(.25)
    for q in(.045,.085,.44,.5,.74,.8):o.append(tube([(q*math.sin(b),-.006,q*math.cos(b)) for b in t[::4]],.004,st,True,res=2))
    for i in range(20):a=(i+.5)*math.pi/10;o.append(tube([(q*math.sin(a),-.006,q*math.cos(a)) for q in(.085,.8)],.004,st,res=2))
    o.append(tube([(1.0*math.sin(b),.02,1.0*math.cos(b)) for b in t[::3]],.045,mat('rm',lin('2a2b30'),Roughness=.35,Coat_Weight=.5),True))
    # lotka
    q=Vector((.35,-1,.33)).normalized();P=lambda u:tuple(q*u+Vector((.0,0,.0)));o.append(tube([P(0),P(.25)],.012,st));o.append(tube([P(.22),P(.62)],.042,gold()));o.append(tube([P(.6),P(.95)],.02,mat('sh',lin('111318'),Roughness=.3)))
    a=q.cross(Vector((0,0,1))).normalized();b=q.cross(a);fl=mat('fl',lin('2470d8'),Roughness=.35)
    for w in(a,b,-a,-b):o.append(mesh([q*.88,q*.98+w*.2,q*1.24+w*.2,q*1.28],[(0,1,2,3)],fl,False))
    rot(group(o),(0,0,22),(-.02,0,0),1.0)
def snooker():
    for (x,y,z),c in(((-.52,0,-.42),'c4131b'),((.52,0,-.42),'f0c21a'),((0,.1,.47),'14161a')):
        p,f=sphere();cc=np.tile(lin(c),(len(p),1))
        if c=='14161a':k=np.arccos(np.clip(p@(np.array([-.12,-.96,.26])/1.0021),-1,1));cc[k<.47]=lin('f5f3ea')
        o=mesh(p,f,mat(attr='col',Roughness=.06,Coat_Weight=1),col=cc);rot(o,(0,0,0),(x,y,z),.52)
        if c=='14161a':
            m=mat('8',lin('14161a'),Roughness=.1);u=Vector((-.12,-.96,.26)).normalized();a=Vector((1,-.125,0)).normalized();b=a.cross(u)*-1 if a.cross(u).z<0 else a.cross(u)
            for dz,rr in((.068,.055),(-.062,.066)):
                tube([Vector((x,y,z))+(u*.98+(a*math.cos(t)*rr+b*(dz+math.sin(t)*rr))/.52).normalized()*.521 for t in np.linspace(0,2*math.pi,40,endpoint=False)],.02,m,True)
def badm():
    o=[];w=mat('w',lin('f8f8f5'),Roughness=.7);v=[];n=16;fe=mat('fe',lin('f4f5f3'),Roughness=.75,Sheen_Weight=.3)
    for i in range(n):
        a=2*math.pi*i/n;d=lambda r,z,s=0:(r*math.cos(a)-s*math.sin(a),r*math.sin(a)+s*math.cos(a),z);o.append(tube([d(.24,-.5),d(.68,1.0)],.016,w,res=4))
        pr=[(.44,.18,.02),(.5,.4,.1),(.58,.68,.15),(.66,.95,.155),(.69,1.06,.11),(.7,1.1,.02)];V=[d(r+.012*(-1)**i,z,-s) for r,z,s in pr]+[d(r+.035,z,s) for r,z,s in pr];o.append(mesh(V,[(j,j+1,j+7,j+6) for j in range(5)],fe,False))
    for z,r in((-.12,.355),(.1,.42)):o.append(tube([(r*math.cos(t),r*math.sin(t),z) for t in np.linspace(0,6.2832,60,endpoint=False)],.014,mat('th',lin('e8e8e4'),Roughness=.6),True,res=4))
    o.append(lathe(spl([(0,-1.0),(.17,-.95),(.27,-.82),(.29,-.62),(.28,-.5),(0,-.48)]),mat('ck',lin('f3efe4'),Roughness=.5)));o.append(lathe([(.293,-.66),(.3,-.65),(.3,-.55),(.29,-.54)],mat('rb',lin('1d8a45'),Roughness=.35)));rot(group(o),(24,-32,0),(-.05,0,-.03),.98)
def snow():
    u=np.linspace(0,1,120);z=-1.5+3*u;e=np.maximum(np.clip((.1-u)/.1,0,1),np.clip((u-.9)/.1,0,1));y=-.2*e**2;w=(.62+.12*(2*u-1)**2)*np.sqrt(np.clip(1-e**2.4,.004,1));P=np.c_[0*u,y,z];o=[ribbon(P,(0,-1,0),w,.05,mat('sb',lin('1769c9'),Roughness=.15,Coat_Weight=1))]
    for a,b,c in((.0,.17,'f4c21c'),(.45,.55,'f5f5f2'),(.83,1,'f4c21c')):k=(u>=a)&(u<=b);o.append(ribbon(P[k]+[0,-.003,0],(0,-1,0),w[k]*1.002,.054,mat('s2',lin(c),Roughness=.15,Coat_Weight=1)))
    bl=mat('b',lin('1b1d22'),Roughness=.45)
    for s in(-.52,.52):
        o+=[box(.62,.07,.3,bl,.03,(0,-.06,s)),box(.1,.42,.3,bl,.05,(.3,-.24,s)),tube([(-.28,-.08,s+.02),(-.2,-.28,s+.02),(0,-.36,s+.02),(.18,-.3,s+.02),(.3,-.2,s+.02)],.055,mat('st',lin('d8262c'),Roughness=.4))]
    rot(group(o),(8,26,-24),(0,0,0),.82)
def sled():
    w=mat('wd',lin('c98a48'),Roughness=.4,Coat_Weight=.5,bump=('n',9,.15));r=mat('rn',lin('c8202a'),Roughness=.25,Coat_Weight=.6);o=[]
    for y in(-.42,.42):
        p=spl([(1.25,-.55),(.6,-.57),(-.8,-.57),(-1.2,-.45),(-1.42,-.12),(-1.35,.2),(-1.12,.28)]);o.append(tube([(a,y,b) for a,b in p],.055,r))
        for x in(-.7,.1,.85):o.append(tube([(x,y,-.55),(x,y*.9,.0)],.05,w))
        o.append(tube([(-1.1,y,.27),(-.7,y*.9,.0)],.04,r))
    for y in np.linspace(-.42,.42,5):o.append(box(2.25,.15,.06,w,.02,(.05,y,.07)))
    for x in(-.7,.1,.85):o.append(box(.1,.95,.07,w,.02,(x,0,.0)))
    rot(group(o),(0,0,32),(.05,0,.12),.86)
def curling():
    g=mat('gr',lin('8d9298'),Roughness=.18,Coat_Weight=.6);t=g.node_tree;b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED');n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=28;c=t.nodes.new('ShaderNodeValToRGB');c.color_ramp.elements[0].position=.4;c.color_ramp.elements[1].position=.62;c.color_ramp.elements[0].color=(*lin('5a6068'),1);c.color_ramp.elements[1].color=(*lin('c5c9cd'),1);tc=t.nodes.new('ShaderNodeTexCoord');t.links.new(tc.outputs['Object'],n.inputs['Vector']);t.links.new(n.outputs[0],c.inputs[0]);t.links.new(c.outputs[0],b.inputs['Base Color'])
    o=[lathe(spl([(0,-.5),(.55,-.5),(.82,-.42),(1.0,-.2),(1.03,0),(1.0,.18),(.82,.36),(.6,.41),(0,.42)]),g)];r=mat('r',lin('d3202a'),Roughness=.2,Coat_Weight=1);o.append(lathe(spl([(.62,.38),(.6,.45),(.4,.5),(0,.52)]),r));o.append(lathe([(1.034,-.07),(1.045,-.06),(1.045,.06),(1.034,.07)],mat('bd',lin('e6e7e6'),Roughness=.6)))
    o.append(tube(spl([(.28,0,.45),(.3,0,.62),(.2,0,.78),(0,0,.82),(-.5,0,.84),(-.72,0,.82)]),.095,r));rot(group(o),(0,0,-28),(0,0,-.12),.96)
def boot(P,h,toe=1.0):
    d=su(ell(P,(-.55,0,-.32),(.52,.27,.25)),ell(P,(.15,0,-.22),(.62,.27,.34)),.18);d=su(d,ell(P,(.55,0,-.3),(.3,.26,.3)),.12);return su(d,cap(P,(.42,0,-.2),(.5,0,h),.29,.31),.2)
def skate():
    def f(P):
        d=boot(P,.85);d=np.maximum(d,P[...,2]-.78-.12*(P[...,0]-.45));d=np.maximum(d,-(P[...,2]+.55));i=cap(P,(.5,0,.35),(.52,0,1.3),.22);d=np.maximum(d,-i)
        return d+.012*np.exp(-((P[...,0]+.3)/.015)**2)
    o=[iso(f,[(-1.2,-.42,-.7),(1,.42,1)],mat(attr='col',Roughness=.3,Coat_Weight=.6,bump=('n',20,.05)),170,pick('f1f1ee',(lambda v:(v[:,2]>.5),'1d4f9f'),(lambda v:v[:,2]<-.5,'20222a')))];s=mat('bl',lin('e8ecf0'),Metallic=.3,Roughness=.2);b=mat('h',lin('20222a'),Roughness=.3)
    o+=[box(1.75,.3,.07,b,.03,(-.1,0,-.56)),box(.3,.12,.28,b,.03,(-.6,0,-.7)),box(.3,.12,.28,b,.03,(.5,0,-.7))]
    u=np.linspace(0,1,60);x=-1.1+2.1*u;zz=-.93+.13*np.clip((.12-u)/.12,0,1)**2;o.append(ribbon(np.c_[x,0*x,zz],(0,0,1),.05,np.interp(u,[0,.08,.95,1],[.1,.24,.24,.12]),s))
    l=mat('l',lin('d8262c'),Roughness=.6)
    for i,t in enumerate(np.linspace(0,1,6)):
        x,z=np.interp(t,[0,.4,1],[-.38,-.02,.12]),np.interp(t,[0,.4,1],[-.02,.12,.62]);o.append(tube(spl([(x+.12,-.29,z-.12),(x+.0,-.2,z+.01),(x-.03,0,z+.05),(x+.0,.2,z+.01)]),.028,l))
    rot(group(o),(0,0,-24),(0,0,.05),.95)
def shoe():
    def f(P):
        d=boot(P,.18);d=np.maximum(d,P[...,2]-.17-.22*(P[...,0]-.3)**2-.1*(P[...,0]>.6)*(P[...,0]-.6));d=np.maximum(d,-(P[...,2]+.5));return np.maximum(d,-cap(P,(.42,0,-.05),(.5,0,.9),.2,.24))
    def sole(P):
        x=P[...,0];w=.235+.05*np.sin((x+.9)*2.2)*(x<.1);c=np.stack([np.clip(x,-.78,.62),0*x],-1);d2=np.hypot(x-c[...,0],P[...,1])-w-.03;top=-.40-.0*x;bot=-.57+.13*np.clip((-x-.45)/.6,0,1)**1.6;dz=np.maximum(P[...,2]-top,bot-P[...,2]);return su(np.maximum(d2,dz),np.maximum(d2,dz),.02)-.02
    o=[iso(f,[(-1.2,-.42,-.6),(1,.42,.6)],mat(attr='col',Roughness=.6,bump=('v',45,.35)),190,pick('1f6fe0',(lambda v:v[:,0]>.62,'f2f3f3'),(lambda v:(v[:,0]<-.72),'f2f3f3')))]
    o.append(iso(sole,[(-1.2,-.45,-.75),(1.05,.45,-.25)],mat(attr='col',Roughness=.5),170,pick('f7f7f4',(lambda v:v[:,2]<-.535+.13*np.clip((-v[:,0]-.45)/.6,0,1)**1.6,'ea5a1c'))));l=mat('l',lin('f7f7f4'),Roughness=.6);og=mat('og',lin('f07a1c'),Roughness=.4)
    for t in np.linspace(0,1,5):x=-.34+.42*t;z=-.05+.17*t;o.append(tube(spl([(x+.07,-.25,z-.12),(x+.01,-.17,z+.02),(x-.02,0,z+.07),(x+.01,.17,z+.02)]),.03,l))
    for a in(0,.16):
        q=[(x+a,-.272+.06*abs(x+a-.2)**2,z) for x,z in zip(np.linspace(-.12,.22,12),np.linspace(-.33,.0,12))];o.append(tube(q,.03,og))
    rot(group(o),(0,-10,-26),(.02,0,.18),1.12)
def helmet():
    vis=lambda P:np.maximum(np.maximum(P[...,1]+.02,P[...,2]-.4),-(P[...,2]+.12))
    def f(P):
        d=su(ell(P,(0,.08,.12),(.8,.98,.84)),ell(P,(0,-.32,-.42),(.6,.68,.42)),.25);d=np.maximum(d,-(P[...,2]+.74));i=ell(P,(0,.08,.1),(.66,.84,.72));d=np.maximum(d,-i);return np.maximum(d,-vis(P))
    c=pick('f4f4f1',(lambda v:np.abs(v[:,0])<.2,'d3202a'),(lambda v:(np.abs(v[:,0])>.2)&(np.abs(v[:,0])<.25),'14161b'),(lambda v:(v[:,2]<-.2)&(v[:,2]>-.45+.35*v[:,1]),'d3202a'),(lambda v:v[:,2]<-.66,'14161b'))
    o=[iso(f,[(-1,-1.15,-.9),(1,1.2,1.1)],mat(attr='col',Roughness=.15,Coat_Weight=1),190,c)]
    o.append(iso(lambda P:np.maximum(np.maximum(np.abs(su(ell(P,(0,.08,.12),(.79,.97,.83)),ell(P,(0,-.32,-.42),(.59,.67,.41)),.25))-.012,P[...,1]-.12),np.maximum(P[...,2]-.44,-(P[...,2]+.16))),[(-1,-1.15,-.3),(1,.3,.6)],mat('v',lin('20304a'),Roughness=.04,Coat_Weight=1,Metallic=.6),190))
    for s in(-1,1):p=lathe([(0,-.03),(.11,-.03),(.11,.03),(.09,.045),(0,.045)],steel());rot(p,(0,90*s,0),(.8*s,.1,.14));o.append(p)
    rot(group(o),(6,0,38),(0,0,0),1.0)
def tyre():
    rb=mat('rb',lin('1a1b1e'),Roughness=.55,bump=('n',30,.12));o=[lathe(spl([(.56,-.4),(.62,-.46),(.8,-.47),(.95,-.42),(1.0,-.34),(1.0,.34),(.95,.42),(.8,.47),(.62,.46),(.56,.4)],120),rb)]
    for a in np.linspace(-.24,.24,4):o.append(lathe([(1.0,a-.02),(1.003,a-.015),(1.003,a+.015),(1.0,a+.02)],mat('gv',(.004,.004,.004),Roughness=.9)))
    o.append(lathe([(.80,.471),(.80,.476),(.875,.462),(.88,.455)],mat('yl',lin('f5c518'),Roughness=.5)))
    s=steel(.2);o.append(lathe(spl([(.58,-.4),(.55,-.2),(.52,.2),(.57,.36),(.6,.42),(.57,.43),(.53,.36)]),s));o.append(lathe([(0,.3),(.13,.3),(.15,.27),(.15,.05)],mat('nt',lin('d3202a'),Metallic=.7,Roughness=.25)))
    for i in range(10):
        a=i*math.pi/5
        for da in(-.1,.1):o.append(ribbon([(r*math.cos(a+da*(r-.1)*1.9),r*math.sin(a+da*(r-.1)*1.9),.24+.1*(r-.1)) for r in np.linspace(.12,.56,10)],(0,0,1),.05,.06,s))
    o.append(lathe([(0,.0),(.42,.0),(.42,-.05)],mat('ds',lin('55585e'),Metallic=1,Roughness=.35)));rot(group(o),(78,0,-32),(0,0,0),1.0)
def bike():
    bl=mat('b',lin('2a2c32'),Roughness=.5);fr=mat('f',lin('d9222b'),Roughness=.18,Coat_Weight=1);s=steel(.2);wh=mat('w',lin('f1f1ee'),Roughness=.3);o=[]
    A,B=(-.98,-.35),(1.02,-.35);t=np.linspace(0,2*math.pi,90,endpoint=False)
    for cx,cz in(A,B):
        o.append(tube([(cx+.66*math.cos(a),0,cz+.66*math.sin(a)) for a in t],.045,bl,True));o.append(tube([(cx+.6*math.cos(a),0,cz+.6*math.sin(a)) for a in t],.035,s,True))
        for i in range(16):a=i*math.pi/8;o.append(tube([(cx,.03*(-1)**i,cz),(cx+.6*math.cos(a),0,cz+.6*math.sin(a))],.007,s,res=2))
        o.append(tube([(cx,-.09,cz),(cx,.09,cz)],.05,s))
    bb,sd,hd,hb=(-.12,-.4),(-.38,.5),(.68,.52),(.73,.34);T=lambda a,b,r,m=fr,y=0,y2=None:o.append(tube([(a[0],y,a[1]),(b[0],y if y2 is None else y2,b[1])],r,m))
    T(bb,sd,.045);T(sd,hd,.042);T(bb,hb,.055);T(hd,hb,.055)
    for y in(-.07,.07):T(bb,A,.025,fr,y);T((-.36,.42),A,.022,fr,y);o.append(tube(spl([(hb[0],y*.7,hb[1]),(.86,y,-.05),(B[0],y,B[1])]),.03,wh))
    T(sd,(-.44,.72),.028,s);o.append(iso(lambda P:su(cap(P,(-.62,0,.76),(-.3,0,.78),.075,.03),cap(P,(-.62,-.06,.76),(-.62,.06,.76),.06),.05),[(-.8,-.2,.6),(-.15,.2,.95)],bl,90))
    T(hd,(.65,.64),.035,s);T((.65,.64),(.82,.68),.035,bl)
    o.append(tube([(.82,-.22,.68),(.82,.22,.68)],.032,bl))
    for y in(-.22,.22):o.append(tube(spl([(.82,y,.68),(.98,y,.67),(1.06,y,.56),(1.0,y,.43),(.86,y,.4)]),.034,bl))
    o.append(tube([(bb[0]+.15*math.cos(a),-.09,bb[1]+.15*math.sin(a)) for a in t[::2]],.022,s,True));T(bb,(.02,-.62),.028,s,-.12);T(bb,(-.26,-.18),.028,s,.12);o+=[box(.14,.12,.04,bl,.01,(.02,-.19,-.63)),box(.14,.12,.04,bl,.01,(-.26,.19,-.17))]
    o.append(tube([(bb[0],-.09,bb[1]+.15),(A[0],-.09,A[1]+.07)],.012,s));o.append(tube([(bb[0],-.09,bb[1]-.15),(A[0],-.09,A[1]-.07)],.012,s));rot(group(o),(0,0,-20),(0,0,.12),.68)
def goggles():
    o=[];gl=mat('gl',lin('1d74d6'),Roughness=.05,Metallic=.75,Coat_Weight=1);rb=mat('r',lin('16181d'),Roughness=.45);st=mat('s',lin('d8232b'),Roughness=.5)
    for s in(-1,1):
        def F(P,k=0,s=s):return ell(P,(.55*s,-.02,0),(.5-k,.26,.33-k))
        o.append(iso(lambda P:np.maximum(su(F(P),F(P),.01),P[...,1]+.0),[(-1.15,-.4,-.45),(1.15,.1,.45)],gl,170))
        a=np.linspace(0,2*math.pi,80,endpoint=False);o.append(tube([(.55*s+.5*math.cos(t),0,.33*math.sin(t)) for t in a],.06,rb,True));o.append(tube([(.55*s+.47*math.cos(t),.09,.3*math.sin(t)) for t in a],.07,rb,True))
    o.append(tube(spl([(-.12,-.02,.06),(0,-.08,.1),(.12,-.02,.06)]),.045,rb))
    b=np.linspace(0,1,70);X=1.02*np.cos(math.pi*b);Y=.02+1.15*np.sin(math.pi*b)**.8
    o.append(ribbon(np.c_[X,Y,.0+.42*np.sin(math.pi*b)],(0,0,1),.035,.13,st));o.append(ribbon(np.c_[X,Y,.0-.02*np.sin(math.pi*b)],(0,0,1),.035,.13,st));rot(group(o),(24,0,24),(0,0,-.08),.96)
def sail():
    h=mat('h',lin('f5f5f2'),Roughness=.15,Coat_Weight=1);o=[]
    def hull(P):
        x=P[...,0];w=.34*np.sqrt(np.clip(1-((x+.25)/1.12)**2,0,1))*np.where(x>.0,np.clip(1-(x/.95)**2,0,1)**.4,1)+1e-3;z=P[...,2];dp=.36*np.clip(1-(np.abs(x)/1.05)**3,0,1)**.7+1e-3;k=np.hypot(P[...,1]/w,np.minimum(z,0)/dp);return np.maximum(np.maximum((k-1)*.2,z-.06*x**2),np.abs(x)-1.0)
    o.append(iso(hull,[(-1.1,-.4,-.45),(1.1,.4,.15)],mat(attr='col',Roughness=.15,Coat_Weight=1),190,pick('f5f5f2',(lambda v:v[:,2]<-.2,'c8202a'),(lambda v:(v[:,2]>-.09)&(v[:,2]<-.03),'1d4fa0'))));w=mat('wd',lin('c98a48'),Roughness=.4)
    o.append(tube([(.12,0,0),(.12,0,2.3)],.028,steel()));o.append(tube([(.12,0,.32),(-.88,-.1,.32)],.025,steel()))
    sm_=mat('sl',lin('f8f8f4'),Roughness=.75);bl=mat('s2',lin('1f62c9'),Roughness=.7)
    def sl(a,b,c,m,bel):
        n=24;V=[];a,b,c=map(np.array,(a,b,c))
        for i in range(n+1):
            for j in range(n+1):u=i/n;q=j/n;p=a*(1-u)+(b*(1-q)+c*q)*u;V.append(p+np.array([0,-bel*math.sin(math.pi*q)*u*(1-.3*u)*1.3,0]))
        return mesh(V,[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(n) for j in range(n)],m)
    o.append(sl((.09,0,2.25),(.09,0,.36),(-.86,-.1,.36),sm_,.2));o.append(sl((.15,0,2.0),(.98,0,.12),(.2,-.12,.28),bl,.16));rot(group(o),(0,-6,-24),(.02,0,-.82),.84)
def kayak():
    def f(P):
        x=P[...,0];w=.3*np.clip(1-(np.abs(x)/1.55)**2.2,0,1)+1e-3;h=.2*np.clip(1-(np.abs(x)/1.6)**4,0,1)+1e-3;z=P[...,2]-.16*(np.abs(x)/1.5)**3;d=(np.sqrt((P[...,1]/w)**2+(z/h)**2)-1)*.17;return np.maximum(d,-ell(P,(.05,0,.2),(.42,.18,.3)))
    o=[iso(f,[(-1.6,-.4,-.35),(1.6,.4,.5)],mat(attr='col',Roughness=.16,Coat_Weight=1),210,pick('f0a516',(lambda v:np.abs(v[:,0])>1.0,'d3331f')))];b=mat('b',lin('15171b'),Roughness=.6);t=np.linspace(0,2*math.pi,70,endpoint=False)
    o.append(tube([(.05+.43*math.cos(a),.19*math.sin(a),.17) for a in t],.035,b,True));o.append(box(.1,.3,.34,b,.04,(.38,0,.2)));g=group(o);rot(g,(0,24,-24),(0,.25,-.05),.86)
    o=[tube([(-1.35,0,0),(1.35,0,0)],.035,mat('sh',lin('22252b'),Roughness=.3,Coat_Weight=.6))]
    for s in(-1,1):o.append(iso(lambda P,s=s:ell(P,(1.45*s,0,0),(.38,.035,.17)),[(min(1.0*s,1.9*s),-.1,-.25),(max(1.0*s,1.9*s),.1,.25)],mat('pd',lin('1f6fe0'),Roughness=.25,Coat_Weight=.8),110))
    rot(group(o),(0,-38,-6),(0,-.55,.02),.72)
def cup():
    g=gold();o=[lathe(spl([(0,-.12),(.14,-.1),(.4,.05),(.6,.35),(.68,.75),(.7,1.05),(.74,1.09),(.7,1.12),(.65,1.07),(.62,.75),(.5,.35),(0,.15)],140),g),lathe(spl([(.1,-.12),(.16,-.2),(.09,-.32),(.1,-.48),(.3,-.62),(.34,-.68),(0,-.68)],80),g)]
    for s in(-1,1):o.append(tube(spl([(.64*s,0,.92),(.95*s,0,.98),(1.08*s,0,.75),(.95*s,0,.42),(.52*s,0,.22)]),.055,g))
    b=mat('bs',lin('1c1d22'),Roughness=.2,Coat_Weight=1);o+=[lathe([(0,-.67),(.42,-.67),(.45,-.7),(.45,-.98),(.52,-1.02),(.52,-1.12),(0,-1.12)],b,smooth=False),]
    p=mat('pl',lin('f2b93a'),Metallic=1,Roughness=.3);o.append(mesh([(.456*math.sin(a),-.456*math.cos(a),z) for z in(-.93,-.76) for a in np.linspace(-.5,.5,16)],[(j,j+1,17+j,16+j) for j in range(15)],p));rot(group(o),(0,0,-14),(0,0,0),.92)
M={'walki':walki,'reczna':handball,'nfl':nfl,'rugby':rugby,'golf':golf,'dart':dart,'snooker':snooker,'badm':badm,'snow':snow,'sanki':sled,'curling':curling,'lyzwy':skate,'bieg':shoe,'zuzel':helmet,'moto':tyre,'kolar':bike,'plyw':goggles,'zagle':sail,'wiosla':kayak,'inne':cup}
