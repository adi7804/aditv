# tancerze 3D do gier tanecznych: krolik, mis, kotka; python tancerz.py <kto> <poza> <skala> <probki> <plik>
import sys,os; D='/home/claude/suknie/'; os.chdir(D)
KTO,POZA,_s,_p,_o=sys.argv[1:6]; sys.argv=['x','x',_s,_p,_o]
exec(compile(open('p_glowa.py').read(),'p_glowa.py','exec'))
def fut(n,c): return prosty(n,c,.85,0,Sheen_Weight=.9,Sheen_Roughness=.4,Subsurface_Weight=.12,Subsurface_Scale=.1)
F={'krolik':((.86,.80,.78),(.95,.55,.60)),'mis':((.33,.15,.06),(.75,.50,.28)),'kotka':((.80,.38,.10),(.95,.85,.72))}[KTO]
M['f']=fut('f',F[0]); M['j']=fut('j',(F[1] if KTO!='krolik' else (.96,.93,.92))); M['ucho']=fut('u',F[1]); M['czarny']=prosty('cz',(.012,.01,.014),.08,0,Coat_Weight=1.); M['bialy']=prosty('b',(1,1,1),.2)
M['nos']=prosty('nos',{'krolik':(.9,.30,.38),'mis':(.03,.015,.01),'kotka':(.85,.30,.32)}[KTO],.25,0,Coat_Weight=.6); M['rum']=prosty('rum',(.95,.35,.38),.9); M['zloto']=prosty('zl',(1,.68,.28),.2,1); M['usta']=prosty('us',(.25,.05,.05),.5)
KOL={'krolik':(.85,.12,.36),'mis':(.55,.03,.05),'kotka':(.10,.50,.42)}[KTO]; M['rl']=prosty('rl',(1,.20,.01),.45,0,Sheen_Weight=.3); M['rp']=prosty('rp',(.01,.22,.95),.45,0,Sheen_Weight=.3); M['str']=prosty('str',KOL,.4,.2,Sheen_Weight=.6); M['str2']=prosty('str2',tuple(min(1,c*1.5+.08) for c in KOL),.45,.1)
# ruch: klatka 0..1 miedzy poza wyjsciowa a koncowa
KL=float(os.environ.get('KL','1'))
ST=dict(b=(0,0),h=0,L=[(-1.05,-.15,1.5),(-1.15,-.45,.85)],R=[(1.05,-.15,1.5),(1.15,-.45,.85)],s=[(-.48,0,0),(.48,0,0)])
def odb(p): z=lambda q:(-q[0],)+tuple(q[1:]); return dict(b=(-p['b'][0],p['b'][1]),h=-p['h'],L=[z(q) for q in p['R']],R=[z(q) for q in p['L']],s=[z(p['s'][1]),z(p['s'][0])])
PR=dict(b=(-.12,0),h=.13,L=[(-1.1,-.15,1.5),(-1.15,-.5,.95)],R=[(1.50,-.1,2.75),(1.50,-.25,4.15)],s=[(-.5,0,0),(.72,-.1,0)])
KU=dict(b=(0,-.50),h=0,L=[(-1.25,.1,1.35),(-1.45,.2,.75)],R=[(1.25,.1,1.35),(1.45,.2,.75)],s=[(-.6,0,0),(.6,0,0)])
SK=dict(b=(0,1.0),h=0,L=[(-1.35,0,3.2),(-1.75,-.2,4.45)],R=[(1.35,0,3.2),(1.75,-.2,4.45)],s=[(-.95,.1,1.05),(.95,.1,1.05)])
KA=dict(b=(0,0),h=0,L=[(-1.35,-.55,1.9),(-1.55,-1.0,2.35)],R=[(1.35,-.55,1.9),(1.55,-1.0,2.35)],s=[(-.5,0,0),(.5,0,0)])
KB=dict(b=(0,0),h=.06,L=[(-1.1,-.6,1.75),(-.17,-1.35,2.0)],R=[(1.1,-.6,1.75),(.17,-1.35,2.0)],s=[(-.5,0,0),(.5,0,0)])
GO=dict(b=(0,.05),h=0,L=[(-1.5,-.1,2.85),(-1.25,-.25,4.3)],R=[(1.5,-.1,2.85),(1.25,-.25,4.3)],s=[(-.52,0,0),(.52,0,0)])
BO=dict(b=(0,0),h=0,L=[(-1.25,-.05,2.15),(-2.15,-.2,2.2)],R=[(1.25,-.05,2.15),(2.15,-.2,2.2)],s=[(-.62,0,0),(.62,0,0)])
DO=dict(b=(0,-.68),h=0,L=[(-1.1,-.6,1.35),(-.62,-1.25,1.55)],R=[(1.1,-.6,1.35),(.62,-1.25,1.55)],s=[(-.95,-.1,0),(.95,-.1,0)])
L1=dict(b=(.22,0),h=.17,L=[(-1.1,-.35,1.65),(-.75,-.95,2.0)],R=[(1.25,-.2,1.6),(1.45,-.65,1.75)],s=[(-.42,0,0),(.60,-.1,0)])
RU={'gora':[ST,GO],'prawo':[ST,PR],'lewo':[ST,odb(PR)],'boki':[ST,BO],'klask':[KA,KB],'dol':[ST,DO],'skok':[ST,KU,SK],'luz':[L1,dict(ST,b=(0,-.1)),odb(L1),dict(ST,b=(0,-.1)),L1]}[POZA]
def mie(a,b,t):
    f=lambda x,y:tuple(u+(v-u)*t for u,v in zip(x,y)); q=dict(b=f(a['b'],b['b']),h=a['h']+(b['h']-a['h'])*t,s=[f(x,y) for x,y in zip(a['s'],b['s'])])
    for k,g in(('L',-1),('R',1)):
        q[k]=[f(x,y) for x,y in zip(a[k],b[k])]; w=abs(b[k][1][2]-a[k][1][2])*.33*math.sin(pi*t); q[k]=[(q[k][0][0]+g*w*.3,)+q[k][0][1:],(q[k][1][0]+g*w,)+q[k][1][1:]]  # dlon idzie lukiem
    return q
_n=len(RU)-1; _i=min(_n-1,int(KL*_n)); _u=KL*_n-_i; P=mie(RU[_i],RU[_i+1],_u*_u*(3-2*_u))
bx,bz=P['b']; T=np.array([bx,0,bz])
def obr(p,a,o): p=np.array(p,float)-o; c,s=math.cos(a),math.sin(a); return np.array([p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c])+o
S0=T+[0,0,2.15]; HC=np.array([bx*.4,-.05,bz+3.12]); ha=P['h']
def gl_(p): return obr(HC+np.array(p),ha,S0+[0,0,.3])
def elip(c,r,m,rot=0):
    o=kula(tuple(c),1,M[m],48); o.scale=r; o.rotation_euler=(0,rot,0); return o
elip(T+[0,.02,1.62],(.80,.68,.95),'f'); elip(T+[0,-.27,1.60],(.56,.47,.72),'j')
for s,k in((-1,0),(1,1)):
    st=np.array(P['s'][k]); hip=T+[s*.38,0,1.0]; kn=(hip+st+[0,0,.3])/2+[s*.16,-.28,.05]
    tube('n',krzywa([hip,kn,st+[0,.02,.28]],30),np.linspace(.34,.24,30),M['f'],32); elip(st+[s*.05,-.16,.18],(.27,.42,.20),'f' if KTO!='krolik' else 'str'); 
    R_=P['R' if k else 'L']; e,h=np.array(R_[0])+[bx,0,0],np.array(R_[1])+[bx,0,0]; 
    sh=T+[s*.60,-.02,2.18]; tube('r',krzywa([sh,e,h],40),np.linspace(.25,.19,40),M['f'],32); elip(h,(.33,.31,.33),'rl' if s<0 else 'rp'); elip(sh,(.26,.26,.26),'f')
    tube('bran',[h+(e-h)/np.linalg.norm(e-h)*.33+.0*a for a in(0,1)],.21,M['zloto'],24) if 0 else kula(tuple(h+(e-h)/np.linalg.norm(e-h)*.27),.255,M['rl' if s<0 else 'rp'],32)
# glowa
elip(gl_((0,0,0)),(1.02,.90,.90),'f',ha); elip(gl_((0,-.62,-.28)),(.44,.36,.31),'j',ha)
elip(gl_((0,-.97,-.13)),(.13,.09,.09),'nos',ha)
def pow(x,z,d=0): # punkt na glowie
    y=-math.sqrt(max(0,1-(x/1.02)**2-(z/.9)**2))*.90; return gl_((x,y+d,z))
for s in(-1,1):
    elip(pow(s*.40,.10,-.005),(.15,.08,.20),'czarny',ha); kula(tuple(pow(s*.40-.045,.18,-.085)),.05,M['bialy']); kula(tuple(pow(s*.40+.05,.03,-.08)),.022,M['bialy'])
    elip(pow(s*.66,-.20,.03),(.17,.06,.11),'rum',ha)
    for g in(0,): tube('brew',[pow(s*.40+x,.42+.05*math.cos(x*9),-.01) for x in np.linspace(-.12,.12,10)],.022,M['usta'] if KTO!='krolik' else M['ucho'],10)
U=[gl_((.17*math.sin(a),-.97-.02*math.cos(a*2),-.30-.15*math.cos(a)+.02)) for a in np.linspace(-1.35,1.35,20)]; tube('usm',U,.022,M['usta'],10); elip(gl_((0,-.955,-.385)),(.095,.04,.06),'rum',ha)
if KTO=='krolik':
    for s in(-1,1):
        zg=.18*s-bx*1.2
        c=krzywa([gl_((s*.36,.05,.75)),gl_((s*.50,.05,1.3)),gl_((s*.58+zg*.5,.0,1.85)),gl_((s*.55+zg,-.1,2.2))],40); q=np.linspace(0,1,40); tube('ucho',c,.24*np.sin(pi*(q*.86+.12))**.55+.01,M['f'],32); tube('uch2',c[3:-3]+np.array([0,-.13,0]),.155*np.sin(pi*(q[3:-3]*.86+.12))**.7,M['ucho'],24)
    for a in np.linspace(-1.15,1.15,11):  # wianek kwiatow
        p=pow(.66*math.sin(a),.68*math.cos(a)**1.0*.98+.02,-.03) if abs(a)<1.2 else 0; r=.10 if int(round(a*5))%2 else .13
        for k in range(5): kula(tuple(p+np.array([r*.62*math.cos(k*1.257),-.02,r*.62*math.sin(k*1.257)])),r*.46,M['str2'] if r>.11 else M['bialy'],16)
        kula(tuple(p+[0,-.06,0]),r*.33,M['zloto'],16)
    tul=prosty('tiul',(.95,.42,.62),.6,0,Alpha=.72); 
    for w,(rr,dz_) in enumerate(((1.42,-.05),(1.30,-.20),(1.16,-.34))):
        a=np.linspace(0,2*pi,500); G=[]
        for t in np.linspace(0,1,14): R=.68+(rr-.68)*t; G.append(np.stack([(R)*np.sin(a),-(R*.9)*np.cos(a),1.32+dz_*t+.10*t*np.sin(a*19+w*2)+.03*np.sin(a*41)*t],-1)+T)
        siatka('tu',np.array(G),tul)
    a=np.linspace(0,2*pi,60); tube('pas',np.stack([.76*np.sin(a),-.66*np.cos(a),0*a+1.33],-1)+T,.07,M['str'],16); elip(T+[0,-.03,1.76],(.83,.80,.68),'str')
if KTO=='mis':
    for s in(-1,1): elip(gl_((s*.72,.08,.68)),(.32,.20,.32),'f',ha); elip(gl_((s*.72,-.07,.68)),(.20,.12,.20),'ucho',ha)
    a=np.linspace(-1.5,1.5,40); tube('pal',[gl_((1.10*math.sin(x),.02,.02+1.02*math.cos(x))) for x in a],.07,M['str'],16)
    for s in(-1,1): elip(gl_((s*1.08,-.02,-.02)),(.18,.34,.36),'str',ha); elip(gl_((s*1.22,-.02,-.02)),(.07,.22,.23),'str2',ha)
    elip(T+[0,-.03,1.68],(.84,.80,.80),'str'); elip(T+[0,.02,2.18],(.60,.56,.28),'str2'); 
    from math import sin,cos
    import bmesh
    gw=[((1 if i%2==0 else .45)*sin(i*pi/5),(1 if i%2==0 else .45)*cos(i*pi/5)) for i in range(10)]; b=bmesh.new(); vs=[b.verts.new(tuple(T+[x*.27,-.85-.02*(1-abs(x)),1.72+y*.27])) for x,y in gw]; b.faces.new(vs); bmesh.ops.triangulate(b,faces=b.faces[:]); me=bpy.data.meshes.new('g'); b.to_mesh(me); b.free(); me.materials.append(M['zloto']); o=bpy.data.objects.new('g',me); col.objects.link(o); q=o.modifiers.new('s','SOLIDIFY'); q.thickness=.07
if KTO=='kotka':
    for s in(-1,1):
        for k,(rr,m,d) in enumerate(((.34,'f',0),(.21,'ucho',-.12))): 
            c=krzywa([gl_((s*.56,d,.55)),gl_((s*.68,d,.95)),gl_((s*.74,d,1.28))],24); q=np.linspace(0,1,24); tube('uc',c,rr*(1-q)**.75+.015,M[m],28)
        for j in range(3): tube('was',[gl_((s*(.42+t*.62),-.84+.18*t*t,-.24+.09*(j-1)+(j-1)*-.10*t)) for t in np.linspace(0,1,10)],.011,M['bialy'],8)
    for x in(-.28,0,.28): tube('pr',[pow(x*(1-.3*t),.62+.2*t,-.01) for t in np.linspace(0,1,8)],.04,M['ucho'],10) if 0 else tube('pr',[pow(x,.5+.28*t,.0) for t in np.linspace(0,1,8)],.035,prosty('pras',(.45,.15,.03),.9),10)
    tube('ogon',krzywa([T+[.3,.6,1.1],T+[1.15,.8,.9],T+[1.55,.7,1.6],T+[1.25,.6,2.3],T+[1.5,.5,2.75]],50),np.linspace(.17,.12,50),M['f'],24)
    a=np.linspace(0,2*pi,500); G=[]
    for t in np.linspace(0,1,14): R=.70+.55*t; G.append(np.stack([R*np.sin(a),-(R*.9)*np.cos(a),1.5-.62*t+.06*t*np.sin(a*15)],-1)+T)
    siatka('sp',np.array(G),M['str'],thick=.03); elip(T+[0,-.03,1.78],(.83,.80,.66),'str'); tube('pas',np.stack([.80*np.sin(a[::8]),-.68*np.cos(a[::8]),0*a[::8]+1.5],-1)+T,.05,M['zloto'],14)
    for s in(-1,1): elip(gl_((.62+s*.17,-.42,.78)),(.19,.11,.15),'str2',s*.4+ha)
    kula(tuple(gl_((.62,-.5,.78))),.08,M['zloto'])
# swiatlo i kamera
L_=open('p_swiatlo.py').read(); L_=L_.replace('exposure=.6','exposure=.05').replace("H=9.3;","H=6.1;").replace("(0,-D,-2.3)","(0,-D,3.0)").replace("Vector((0,0,-2.65))","Vector((0,0,2.68))").replace("resolution_x=1080; sc.render.resolution_y=1440","resolution_x=1080; sc.render.resolution_y=1220").replace("'/home/claude/suknie/'+OUT","OUT").replace("(0,0,-2.2)","(0,0,2)").replace("(-9.5,-7,4.5)","(-7,-9,9)").replace("(8,-9,1)","(8,-9,4)").replace("(5,7,5)","(5,6,8)").replace("(-6,6,3)","(-6,6,6)").replace("(0,0,-3)","(0,0,2)").replace("(0,0,-1.5)","(0,0,2)").replace("(0,0,-2)","(0,0,2)").replace("(0,-12,-7),(0,0,-5)","(0,-12,1),(0,0,2)").replace("default_value=.35","default_value=.6")
exec(compile(L_,'s','exec'))
