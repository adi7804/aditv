ZLOTO=(1,.74,.33); SREB=(.86,.9,.97)
M['futro']=wlos('futro',(.985,.98,.975),rough=.5,rr=.75); M['podfutro']=prosty('pf',(.95,.95,.96),.9)
M['srebro']=prosty('srebro',(.9,.91,.94),.16,1); M['zloto']=prosty('zloto',(1,.68,.28),.2,1); M['perla']=prosty('perla',(.9,.88,.85),.18,0,Coat_Weight=1.,Sheen_Weight=.3)
M['krysz']=prosty('krysz',(.95,.98,1),.02,0,Transmission_Weight=.9,IOR=2.1)
KAM=dict(szafir=(.03,.12,.55),rubin=(.6,.01,.05),szmaragd=(.01,.38,.13),ametyst=(.3,.06,.55),roz=(.9,.25,.45),topaz=(.85,.38,.03),akwa=(.08,.5,.6))
def kamien(k):
    if k not in M: M[k]=prosty(k,KAM[k],.03,0,Transmission_Weight=.8,IOR=1.77,Coat_Weight=.5)
    return M[k]
M['skora']=prosty('skora',(.8,.8,.8),.5,0,Subsurface_Weight=.15,Subsurface_Scale=.1)
def skora(hold=True):
    L=[kula((0,.15,.0),(.80,.95,1.12),M['skora'],64),tube('szyja',[(0,.2,-.7),(0,.16,-1.0),(0,.12,-1.3),(0,.1,-1.7)],[.38,.37,.38,.42],M['skora'],48)]
    n,m=120,121; z=np.linspace(-1.3,-4.2,n); th=np.linspace(-pi,pi,m); a=[gl(cialo(z,i)) for i in range(3)]; P=np.stack([a[0][:,None]*.965*np.sin(th),a[2][:,None]-a[1][:,None]*.965*np.cos(th),np.broadcast_to(z[:,None],(n,m))],-1); L.append(siatka('tors',P,M['skora']))
    for o in L: o.is_holdout=hold
def koronkaM(c=(.95,.94,.92),rep=3):
    m=bpy.data.materials.new('kor'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=.7
    t=N.new('ShaderNodeTexCoord'); mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(rep,1,1); im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load('/home/claude/suknie/koronka.png'); im.image.colorspace_settings.name='Non-Color'
    L.new(t.outputs['UV'],mp.inputs['Vector']); L.new(mp.outputs['Vector'],im.inputs['Vector']); L.new(im.outputs['Color'],b.inputs['Alpha']); return m
def falbana(base,kier,dl,mat,fale=24,am=.07,rz=14):  # base (m,3), kier (m,3) kierunek
    base=np.asarray(base,float); kier=np.asarray(kier,float); kier/=np.linalg.norm(kier,axis=1,keepdims=True); m=len(base); u=np.linspace(0,1,m); T=np.gradient(base,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; N=np.cross(T,kier)
    w=np.sin(u*2*pi*fale+1.3*np.sin(u*19)); P=[]
    for t in np.linspace(0,1,rz): P.append(base+kier*dl*t+N*(am*w*t**.8)[:,None]+T*(am*.4*np.cos(u*2*pi*fale*1.0)*t)[:,None])
    return siatka('fal',np.array(P),mat)
_roza={}
def plat(mat,k,otw):
    ns,nt=9,9; r=np.random.default_rng(k); s=np.linspace(-1,1,ns)[None,:]; t=np.linspace(0,1,nt)[:,None]; w=.62*np.sin(np.clip(t*.86+.14,0,1)*pi*.62)**.8
    an=s*w*1.15; R=.10+t**1.2*otw*.75; z=t*(1-otw*.55)*.95-.25*otw*t**3; rr=R+.06*np.sin(s*5+k)*t**3; cur=.16*t**5*(1+otw)
    return np.stack([(rr+cur)*np.cos(an),(rr+cur)*np.sin(an),z-cur*.9+0*s],-1)
def roza(p,d,r,c,sd=0):
    key=(tuple(c),sd%4)
    if key not in _roza:
        mat=prosty('roza'+str(len(_roza)),c,.55,0,Subsurface_Weight=.2,Subsurface_Scale=.06,Sheen_Weight=.4); V=[];F=[];o=0
        for k in range(19):
            q=plat(mat,k+sd%4*50,.04+.92*(k/18)**1.05); a=k*2.4; c_,s_=math.cos(a),math.sin(a); q=np.stack([q[...,0]*c_-q[...,1]*s_,q[...,0]*s_+q[...,1]*c_,q[...,2]],-1); n,m,_=q.shape; I=np.arange(n*m).reshape(n,m)+o
            V.append(q.reshape(-1,3)); F.append(np.stack([I[:-1,:-1],I[:-1,1:],I[1:,1:],I[1:,:-1]],-1).reshape(-1,4)); o+=n*m
        me=bpy.data.meshes.new('roza'); me.from_pydata(np.concatenate(V).tolist(),[],np.concatenate(F).tolist()); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(mat); _roza[key]=me
    o=bpy.data.objects.new('r',_roza[key]); o.location=p; o.scale=(r,)*3; o.rotation_euler=Vector(d).to_track_quat('Z','Y').to_euler(); o.rotation_euler.rotate_axis('Z',sd*1.7); k=o.modifiers.new('s','SOLIDIFY'); k.thickness=.02; col.objects.link(o)
def listek(p,d,dl,c=(.06,.2,.05),mat=None,sz=.3,up=(0,-1,.2)):
    d=np.array(d,float); d/=np.linalg.norm(d); a=np.cross(d,up); a/=np.linalg.norm(a)+1e-9; n=np.cross(a,d); t=np.linspace(0,1,10)[:,None]; s=np.linspace(-1,1,7)[None,:]; w=sz*np.sin(pi*t**.8)
    P=np.array(p)+ (d[None,None]*t[...,None]+a[None,None]*(s*w)[...,None]+n[None,None]*(.18*np.abs(s)*w-.25*t**2)[...,None])*dl
    k='l'+str(c)
    if mat is None and k not in M: M[k]=prosty(k,c,.45,0,Subsurface_Weight=.1)
    return siatka('lis',P,mat or M[k],thick=.012*dl)
def plaski(name,XY,p,ex,ey,r,mat,gr=.05):
    import bmesh
    ex=np.array(ex,float);ex/=np.linalg.norm(ex);ey=np.array(ey,float);ey-=ex*np.dot(ex,ey);ey/=np.linalg.norm(ey)
    b=bmesh.new(); vs=[b.verts.new((np.array(p)+r*(x*ex+y*ey)).tolist()) for x,y in XY]; b.faces.new(vs); bmesh.ops.triangulate(b,faces=b.faces[:]); me=bpy.data.meshes.new(name); b.to_mesh(me); b.free(); me.materials.append(mat); o=bpy.data.objects.new(name,me); col.objects.link(o); k=o.modifiers.new('s','SOLIDIFY'); k.thickness=gr*r; k.offset=0; q=o.modifiers.new('b','BEVEL'); q.width=gr*r*.3; q.segments=2
GW=[((1 if i%2==0 else .45)*math.sin(i*pi/5),(1 if i%2==0 else .45)*math.cos(i*pi/5)) for i in range(10)]
def motyl(p,ex,ey,r,mat,otw=.55):
    ex=np.array(ex,float);ex/=np.linalg.norm(ex);ey=np.array(ey,float);ey-=ex*np.dot(ex,ey);ey/=np.linalg.norm(ey); n=np.cross(ex,ey); n=n if n[1]<0 else -n
    def sk(a,l,w): return [(t*l*math.cos(a)-w*math.sin(pi*t**.7)*g*math.sin(a),t*l*math.sin(a)+w*math.sin(pi*t**.7)*g*math.cos(a)) for g,T in((1,np.linspace(0,1,14)),(-1,np.linspace(.95,.05,13))) for t in T]
    for g in(-1,1):
        e=ex*g*math.cos(otw)+n*math.sin(otw)
        plaski('sk',sk(.75,1.05,.36),p,e,ey,r,mat,.03); plaski('sk',sk(-.7,.8,.3),p,e,ey,r,mat,.03)
        kula(np.array(p)+r*(e*.62+ey*.55),r*.085,M['perla']); kula(np.array(p)+r*(e*.45-ey*.4),r*.07,M['perla'])
    tube('ct',[np.array(p)+ey*r*y+n*.04*r for y in np.linspace(-.5,.35,8)],r*.06,M['zloto'],10)
def metal(n): return M['zloto'] if n==ZLOTO else M['srebro']
# ---------- suknia
def suknia(o):
    nit=o.get('nit',ZLOTO); me=metal(nit); mo=o['haft']; W=o.get('wel',False); c=o['kolor']
    def mat(n,c,h): return tkanina(n,c,h,nit=nit,sheen=1. if W else .25,rough=.75 if W else .4,aniso=0 if W else .7,met=0 if W else .55,weave=.1 if W else .03)
    mst,msp,mre=mat('st',c,f'st_{mo}.png'),mat('sp',o.get('dol',c),f'sp_{mo}.png'),mat('re',o.get('rek',c),None)
    pe=json.load(open('perly2.json'))[mo]; dek=o.get('dekolt')
    n,m=160,241; z0=-1.74 if dek else -1.28; z=np.linspace(-1.28,-4.3,n); R=[gl(cialo(z,i)) for i in range(3)]; u=np.linspace(0,1,m); th=(u-.5)*2*pi
    if dek: z=np.where(z>-1.72,-1.72+(z+1.72)*.0,z); k=np.argmin(np.abs(np.linspace(-1.28,-4.3,n)+1.72)); R=[np.where(np.arange(n)<k,a[k]*(1 if j==2 else .96),a) for j,a in enumerate(R)]
    zg=np.linspace(0,1,n)[:,None]; mar=.012*np.sin(zg*70+3*np.cos(th*2))*ss(.55,.95,zg)*np.cos(th)**2+.01*np.sin(zg*38+2*np.sin(th*3))*ss(.3,.6,zg)*np.abs(np.sin(th))
    def dz(t): return (-.16*np.cos(t)+.10) if dek else 0*t
    P=np.stack([(R[0][:,None]+mar)*np.sin(th),R[2][:,None]-(R[1][:,None]+mar)*np.cos(th),z[:,None]+dz(th)*(1-ss(.1,.4,zg))],-1); siatka('stanik',P,mst)
    def na(u,v,of=0):
        i=min(n-1,int(v*(n-1))); t=(u-.5)*2*pi; return np.array([(R[0][i]+of)*math.sin(t),R[2][i]-(R[1][i]+of)*math.cos(t),z[i]+float(dz(np.array(t)))*(1-float(ss(.1,.4,np.array(v))))])
    n2,m2=420,1601; t=np.linspace(0,1,n2)[:,None]; th2=(np.linspace(0,1,m2)-.5)*2*pi; zs=-4.02-t*4.6
    def spod(ex,A0,sd,zs_=0):
        Rx=.97+2.5*(1-np.exp(-t*2.6))+.25*t+ex; Ry=.70+2.1*(1-np.exp(-t*2.4))+.25*t+ex
        g=faldy(th2,t,[(17,.75),(29,.35),(8,.3)],sd); dr=faldy(th2,t,[(46,.5),(61,.4)],5); A=(.04+.42*ss(.02,.42,t)+.12*t)*A0
        D=g*A+dr*.06*np.exp(-t*4.5)*ss(0,.03,t)+.01*np.sin(t*40+4*np.sin(th2*3))*ss(.1,.5,t); return np.stack([(Rx+D)*np.sin(th2),-(Ry+D)*np.cos(th2),np.broadcast_to(zs,(n2,m2))+0*D],-1)
    PS=spod(0,.75 if o.get('wierzch') else 1,o.get('sd',3)); siatka('spod',PS,msp)
    for x,y,r in pe['st']:
        if .22<x/4096<.78 and y/2048<.86 and (not dek or y/2048>.2): kula(na(x/4096,y/2048,.01),max(.014,min(.035,r*.0016)),M['krysz'] if r>12 else M['perla'],gran=r>12)
    for x,y,r in pe['sp']:
        p=PS[int(y/3072*(n2-1)),int(x/8192*(m2-1))]
        if p[1]<.3 and r>3 and (not o.get('wierzch') or abs(p[0])<1.3): kula(p,max(.016,min(.038,r*.0017)),M['krysz'] if r>11 else M['perla'],gran=r>11)
    if o.get('wierzch'):  # druga suknia rozcieta z przodu
        Q=spod(.16,1,8); mw=mat('wi',o['wierzch'],None); b=.34+.62*t[:,0]**.8; s_=np.linspace(0,1,700)
        K=np.zeros((n2,700,3))
        for i in range(n2):
            a=b[i]+(2*pi-2*b[i])*s_; a=np.where(a>pi,a-2*pi,a); ii=(a/(2*pi)+.5)*(m2-1)
            for k in range(3): K[i,:,k]=np.interp(ii,np.arange(m2),Q[i,:,k])
        siatka('wierzch',K,mw,thick=.02)
        for j in(0,-1):
            e=K[4::5,j]+[0,-.03,0]
            if o.get('brzeg')=='koronka': falbana(e[::-1] if j else e,np.tile([(-1. if j==0 else 1.)*1,-.5,.1],(len(e),1)),.32,koronkaM(rep=6),30,.04)
            tube('br',e,.045,me,12)
            for p in e[::2]: kula(p+[0,-.05,0],.035,M['perla'])
    if o.get('falbany'):
        for v in o['falbany']:
            i=int(v*(n2-1)); tt=np.linspace(0,1,14); wy=np.stack([np.sin(th2),-np.cos(th2),0*th2],-1); ww=np.sin(70*th2+1.5*np.sin(5*th2)); siatka('fk',np.array([PS[i+int(52*q)]+wy*(.05+.06*q+.035*q*ww)[:,None] for q in tt]),koronkaM(rep=7)); tube('fw',(PS[i]+wy*.07)[::4],.028,me,8)
            if o.get('kwiaty'): 
                for q in range(-5,6): p=PS[i,int((.5+q*.045)*(m2-1))]; roza(p+[0,-.06,.02],(p[0]*.3,-1,.25),.13,o['kwiaty'][q%len(o['kwiaty'])],q)
    pz=lambda x:.03-.10*math.cos((x-.5)*2*pi)
    tube('pas',[na(x,.905,.035)+[0,0,pz(x)] for x in np.linspace(0,1,120)],.045,me,12)
    for x in np.linspace(.25,.75,46): kula(na(x,.905,.085)+[0,0,pz(x)],.032,M['perla'])
    # rekawy
    pr=o.get('rece','zlozone'); sz=o.get('rekaw','prosty')
    for s in(-1,1):
        kon={'mufka':[(s*.95,-1.5,-4.2),(s*.55,-1.62,-4.2)],'bukiet':[(s*.85,-1.45,-4.1),(s*.28,-1.62,-4.0)],'zlozone':[(s*.95,-1.42,-4.06),(s*.44,-1.62,-4.0)]}[pr]
        sr=krzywa([(s*.95,.05,-2.15),(s*1.35,-.02,-2.45),(s*1.72,-.12,-3.05),(s*1.88,-.32,-3.72),(s*1.58,-.9,-4.10)]+kon,200); q=np.linspace(0,1,200)
        pro={'prosty':[.36,.50,.52,.44,.38,.35,.33],'bufka':[.45,.74,.80,.42,.35,.33,.32],'dzwon':[.36,.48,.48,.42,.42,.47,.56]}[sz]
        r=np.interp(q,[0,.08,.2,.34,.5,.7,1],pro); r=np.convolve(np.pad(r,8,'edge'),np.ones(17)/17,'valid')
        if sz=='dzwon' and pr!='mufka': r=r*(1-.25*ss(.9,1,q))
        ba=.16 if sz=='bufka' else .07
        def f(v,a): 
            w=.035*np.sin(v*95+2.2*np.sin(a+1)+1.2*np.sin(v*17))*(ss(.38,.5,v)*(1-ss(.68,.8,v)))+.018*np.sin(v*60+3*np.sin(a*2))*ss(.5,.9,v)
            return 1+w+(ba*np.abs(np.sin(a*9+.6*np.sin(v*9)))-ba*.5)*np.exp(-((v-.2)/.14)**2)*1.5
        tube('rek',sr,r,mre,160,f); _,T,AA,BB=rama(sr)
        def ob(i,rr,g=.035): tube('op',[sr[i]+AA[i]*rr*math.cos(a)+BB[i]*rr*math.sin(a) for a in np.linspace(0,2*pi,60)],g,me,10)
        ob(70,r[70]*1.1)
        if sz=='bufka':
            i=70; B=np.array([sr[i]+AA[i]*r[i]*1.05*math.cos(a)+BB[i]*r[i]*1.05*math.sin(a) for a in np.linspace(0,2*pi,160)]); falbana(B,B-sr[i]+T[i]*.9,.34,koronkaM(rep=1),14,.05)
        if pr!='mufka':
            i=168 if pr=='zlozone' else 160; ob(i,r[i]*1.06,.04); ob(i-6,r[i-6]*1.05,.02); B=np.array([sr[i]+AA[i]*r[i]*1.05*math.cos(a)+BB[i]*r[i]*1.05*math.sin(a) for a in np.linspace(0,2*pi,160)]); falbana(B,(B-sr[i])*.45+T[i]*.5,.42,koronkaM(rep=1),12,.05)
    if pr=='mufka': futro('mufka',krzywa([(-.95,-1.62,-4.22),(-.4,-1.84,-4.25),(.4,-1.84,-4.25),(.95,-1.62,-4.22)],60),.40,M['futro'],120000,.27,r=.0034,kepki=3600)
    if pr=='bukiet':
        K=o['kwiaty']; r_=np.random.default_rng(2); C=np.array([0,-1.75,-3.95])
        for i in range(22):
            a=i*2.4; rr=.17*math.sqrt(i); d=np.array([rr*math.cos(a)*1.15,-1.1+rr*.9,rr*math.sin(a)+.1]); d/=np.linalg.norm(d); roza(C+d*.62*np.array([1.25,.7,1.05]),d,.27*(1-.006*i)*r_.uniform(.85,1.1),K[i%len(K)],i)
        for i in range(26): a=i*2*pi/26; d=(math.cos(a),-.25,math.sin(a)); listek(C+np.array([.5*math.cos(a),.1,.45*math.sin(a)]),d,r_.uniform(.42,.62),[(.06,.2,.05),(.1,.27,.08),(.16,.3,.16)][i%3])
        for s in(-1,1): tube('wst',krzywa([C+[0,-.1,-.5],C+[s*.18,-.35,-.9],C+[s*.10,-.5,-1.3],C+[s*.3,-.6,-1.75]],40),.045,mre,12)
    if pr=='zlozone': 
        M['rek_']=tkanina('rekw',(.80,.78,.76),None,rough=.45,aniso=0,sheen=.3,weave=.02)
        for s in(-1,1): kula((s*.20,-1.70+.05*s,-4.0),(.33,.15,.19),M['rek_'],48)
        for j in range(4): zj=-3.88-.085*j; tube('pal',krzywa([(.22,-1.80,zj+.01),(.02,-1.90,zj),(-.20,-1.885,zj-.01),(-.36+.03*abs(j-1),-1.78,zj-.02)],24),np.linspace(.052,.040,24),M['rek_'],16); kula((-.36+.03*abs(j-1),-1.78,zj-.02),.040,M['rek_'])
        tube('kciuk',krzywa([(.25,-1.72,-3.86),(.08,-1.80,-3.80),(-.08,-1.80,-3.81)],20),np.linspace(.058,.045,20),M['rek_'],16); kula((-.08,-1.80,-3.81),.045,M['rek_'])
    # kolnierz, peleryna
    k=o.get('kol')
    if k=='futro':
        futro('kol',[(.80*math.sin(a),.06-.70*math.cos(a),-1.60+.20*(1-math.cos(a))/2) for a in np.linspace(0,2*pi,90)],.27,M['futro'],120000,.25,r=.0034,kepki=3800)
    if k=='wachlarz':
        for L_,am,re in((1.15,.05,3),):
            a=np.linspace(-2.25,2.25,300); B=np.stack([.62*np.sin(a),.12+.5*np.cos(a),-1.55-.25*np.cos(a)**2*0-.22*(np.abs(a)/2.25)**3],-1); D=np.stack([np.sin(a)*1.0,.55+.15*np.cos(a),1.05-.45*(np.abs(a)/2.25)**2],-1); falbana(B,D,L_,koronkaM(rep=re),15,am)
    if k in('koronka','stojka'):
        a=np.linspace(0,2*pi,300); z_=-1.60 if not dek else -1.72
        if not dek: B=np.stack([.47*np.sin(a),.12-.46*np.cos(a),np.full(300,-1.33)],-1); falbana(B,np.stack([np.sin(a)*.8,-np.cos(a)*.8,np.full(300,-.55 if k=='koronka' else .5)],-1),.62 if k=='koronka' else .22,koronkaM(rep=2),16,.06); tube('kk',B,.035,me,10)
    if dek:
        B=np.array([na(x,0,.02) for x in np.linspace(0,1,300)]); a_=2*pi*(np.linspace(0,1,300)-.5); B=B+np.stack([np.sin(a_)*.04,-np.cos(a_)*.05,0*a_+.03],-1); D=np.stack([np.sin(a_),-np.cos(a_)*.5,-.50-.35*np.cos(a_)**2],-1); falbana(B,D,.42,koronkaM(rep=3),22,.04); tube('dk',B,.03,me,10)
        for i,a in enumerate(np.linspace(-1.5,1.5,33)): kula((.44*math.sin(a),.11-.45*math.cos(a),-1.42-.10*math.cos(a)),.038,M['perla'] if nit!=ZLOTO or i%2 else M['zloto'])
        kula((0,-.40,-1.62),(.05,.03,.075),kamien(o['kamien']))
    bz=np.array([0,-1.0,-2.02]) if k=='futro' else na(.5,.16 if not dek else .17,.06)
    if not dek:
        kula(bz,(.13,.07,.16),kamien(o['kamien'])); tube('br',[bz+[.15*math.cos(a),0,.18*math.sin(a)] for a in np.linspace(0,2*pi,50)],.022,me,10)
        for a in np.linspace(0,2*pi,17)[:-1]: kula(bz+[.19*math.cos(a),0,.225*math.sin(a)],.026,M['krysz'],gran=True)
        kula(bz+[0,-.02,-.36],(.05,.05,.085),M['perla'])
    if o.get('pel'):
        nv,nu=260,900; v=np.linspace(0,1,nv)[:,None]; u=np.linspace(0,1,nu)[None,:]; zc=-1.52-.5*ss(0,.16,v)-5.9*np.clip(v-.06,0,1)**1.02; zk=zc[:,0]; X=[1.52,1.75,2.0,2.4,3.0,4.0,5.5,7.5]
        ox=np.interp(-zk,X,[.70,1.25,1.78,2.16,2.42,2.72,3.0,3.3]); oy=np.interp(-zk,X,[.62,.82,.98,1.08,1.15,1.3,1.5,1.7]); otw=np.interp(-zk,[1.52,1.9,2.3,3.0,4.0,5.5,7.5],[.2,.26,.42,.80,1.12,1.25,1.25])
        sm=lambda a:np.convolve(np.pad(a,12,'edge'),np.ones(25)/25,'valid'); ox,oy,otw=[sm(a)[:,None] for a in(ox,oy,otw)]; al=otw+(2*pi-2*otw)*u; dd=faldy(al,v,[(9,.6),(15,.4)],11)*.24*ss(.12,.6,v)
        PC=np.stack([(ox+dd)*np.sin(al),.1-(oy+dd)*np.cos(al),np.broadcast_to(zc,al.shape)],-1); siatka('pel',PC,tkanina('pel',o['pel'],f'pe_{mo}.png',nit=nit,sheen=.8,rough=.8,aniso=0,weave=.12),thick=.03)
        for j in(0,-1):
            b=PC[::6,j].copy(); b[:,1]-=.05
            if o.get('obr','futro')=='futro': futro('brzeg',b,.15,M['futro'],90000,.21,r=.0034,kepki=4200)
            else:
                tube('brz',b,.07,me,14)
                for q,p in enumerate(b): kula(p+[0,-.09,0],.045,M['perla'] if q%2 else kamien(o['kamien']))
    if o.get('motyle'):
        r_=np.random.default_rng(6); mm=[prosty('mo%d'%i,c,.35,.3,Coat_Weight=.6) for i,c in enumerate(o['motyle'])]
        for q in range(9): 
            x=.5+(-.17+.34*q/8); p=PS[int((.33+.20*(q%3)/2+.05*(q%2))*(n2-1)),int(x*(m2-1))]; an=r_.uniform(-.6,.6); motyl(p+[0,-.1,0],(math.cos(an),0,math.sin(an)),(-math.sin(an),-.25,math.cos(an)),.24,mm[q%len(mm)])
        for s in(-1,1): motyl((s*1.25,-.62,-2.35),(1,.3*s,-.3*s),(.3*s,-.3,1),.26,mm[0])
    if o.get('rozeT'): 
        for s in(-1,1):
            for q in range(4): p=na(.5+s*(.025+.035*q),.905,.10)+[0,0,pz(.5+s*.03*q)]; roza(p,(p[0]*.6,-1,.1),.15-.015*q,o['kwiaty'][q%len(o['kwiaty'])],q)
# ---------- wlosy
def na_gl(d,k=1.05): d=np.asarray(d,float); d=d/np.linalg.norm(d,axis=-1,keepdims=True); return np.array([0,.15,0])+d*np.array([.80,.95,1.12])*k
def linia(phi,k=1.03):  # linia wlosow wokol buzi; phi 0 = czubek
    x=.73*np.sin(phi); z=.06+.90*np.cos(phi); q=np.sqrt(np.clip(1-(x/.8)**2-(z/1.12)**2,0,1)); return np.stack([x,.15-.95*q,z],-1)
def kepy(G,ile,sz,sd,zw=.75,los=.0016):  # G (K,n,3) pasma prowadzace
    r=np.random.default_rng(abs(int(sd))); K,n,_=G.shape; q=np.linspace(0,1,n); of=r.normal(0,1,(K,ile,1,3)); of/=np.linalg.norm(of,axis=-1,keepdims=True); of*=r.uniform(0,1,(K,ile,1,1))**.5
    s=(sz if np.ndim(sz) else np.full(n,sz))*(1-zw*q**4); return (G[:,None]+of*s[None,None,:,None]+np.cumsum(r.normal(0,los,(K,ile,n,3)),2)).reshape(-1,n,3)
def czapka(cel,K=420,sd=1,wyb=.05,zak=2.15,konw=.10):  # zaczesane od linii wlosow do punktu cel
    r=np.random.default_rng(abs(int(sd))); G=[]; cel=np.asarray(cel,float); tc=(cel-[0,.15,0])/np.array([.8,.95,1.12])
    for k in range(K):
        f=r.uniform(-zak,zak); a=linia(np.array(f)); d0=(a-[0,.15,0])/np.array([.8,.95,1.12]); d0/=np.linalg.norm(d0); dc=tc/np.linalg.norm(tc); s=np.linspace(0,1,40); om=math.acos(np.clip(d0@dc,-.999,.999)); D=(np.sin((1-s)*om)[:,None]*d0+np.sin(s*om)[:,None]*dc)/math.sin(om)
        P=na_gl(D,1.0)+ (D*np.array([.8,.95,1.12])/1)*(0.05+2.0*r.uniform(0,wyb)+.10*np.sin(s*pi))[:,None]; ce=cel+r.normal(0,konw,3); w=ss(.72,1,s)[:,None]; P=P*(1-w)+ce*w; zle=(P[:,1]<-.1)&((P[:,0]/.76)**2+((P[:,2]-.06)/.92)**2<.93)
        if not zle.any(): G.append(P)
    return np.array(G)
def spad(K,sd,dol=-3.25,fala=.2,obr=3.,szer=1.,prosto=False,przod=1.,start=None,gest=1):
    r=np.random.default_rng(abs(int(sd))); G=[]
    for k in range(K):
        s=1 if k%2 else -1; b=r.uniform(); f=r.uniform(); y0=-.72+1.35*b; z0=.2+math.sqrt(max(0,1-((y0-.15)/1.02)**2))*1.0
        d=dol; c=[(s*.05,y0,z0),(s*(.50+.05*f),y0*.92+.02,z0*.90+.02),(s*(.88+.14*f),-.28+1.0*b,.16),(s*(.94+.24*f),-.30+1.0*b,-.62),(s*(.90+.34*f)*szer,-.42+1.05*b,-1.3)]
        if d<-1.6: c+=[(s*(1.02+.42*f)*szer,-.72+1.25*b-.15*f,-1.3+(d+1.3)*.42),(s*(1.0+.45*f)*szer,-.98*przod+1.5*b,-1.3+(d+1.3)*.78),(s*(.95+.4*f)*szer,-1.02*przod+1.5*b,d-.3*r.uniform())]
        else: c+=[(s*(.80+.30*f),-.45+1.05*b,d-.12*r.uniform())]
        g=krzywa(c,72); q=np.linspace(0,1,72); ph=r.uniform(0,6.28); w=.02+fala*ss(.28,.75,q); fr=2*pi*(obr+r.uniform(-.25,.25)); G.append(g+np.stack([w*np.cos(ph+fr*q),w*np.sin(ph+fr*q),0*q],-1))
    return np.array(G)
def warkocz(path,R,n=500,zw=7,sd=3,kon=.6,sc=(1,.7)):  # trzy pasma
    C,T,A,B=rama(krzywa(path,150)); q=np.linspace(0,1,150); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; r=np.random.default_rng(abs(int(sd))); O=[]; g=R*(1-(1-kon)*q)
    for k in range(3):
        f=d*zw/ (R/.16)*.62+k*2*pi/3; c=C+A*(g*1.05*np.sin(f))[:,None]+B*(g*.55*np.sin(2*f))[:,None]
        of=r.normal(0,1,(n,3)); of/=np.linalg.norm(of,axis=1,keepdims=True); of*=r.uniform(.55,1,(n,1)); O.append(c[None]+(of[:,None,:]*g[None,:,None]*.66)+np.cumsum(r.normal(0,.0012,(n,150,3)),1))
    P=np.concatenate(O); O2=[]
    return P[:,::2]
def ogon(p,dl=.45,sz=.16,K=26,sd=2):
    r=np.random.default_rng(sd); G=[]
    for k in range(K): x,y=r.normal(0,.5,2); G.append(krzywa([(p[0],p[1],p[2]+.06),(p[0]+x*sz*.7,p[1]+y*sz*.7,p[2]-dl*.4),(p[0]+x*sz,p[1]+y*sz,p[2]-dl*r.uniform(.8,1.1))],24))
    return np.array(G)
def kok(C,R,n=9000,sd=4,zwoj=4):
    r=np.random.default_rng(abs(int(sd))); O=[]; C=np.array(C,float); K=150
    for k in range(K):  # petle wokol osi ku kamerze/gorze
        th=r.uniform(.15,pi*.62); a0=r.uniform(0,2*pi); L=r.uniform(2.0,3.4); a=a0+np.linspace(0,L,40); t=th+.35*np.sin(np.linspace(0,pi,40))*r.uniform(-1,1); O.append(C+R*np.stack([np.sin(t)*np.cos(a),-np.sin(t)*np.sin(a)*.95,np.cos(t)*.85],-1))
    return kepy(np.array(O),n//K,R*.16,sd,zw=.5)
def kitka(C,dol,K,sd,sz=.5,fala=.14,obr=2.5,strona=0):
    r=np.random.default_rng(abs(int(sd))); G=[]; C=np.array(C,float)
    for k in range(K):
        a=r.uniform(0,2*pi); f=r.uniform()**.5; x,y=f*math.cos(a),f*math.sin(a); g=krzywa([C+[0,0,0],C+[x*.15+strona*.25,y*.15+.05,.22],C+[x*sz*.7+strona*.75,y*.35+.1,-.1],[C[0]+x*sz+strona*1.05,.15+y*.4,-.9],[C[0]+x*sz+strona*1.1,-.35+y*.4,-1.9],[C[0]+x*sz*.8+strona*1.0,-.75+y*.35,dol-.9*r.uniform()**2+.3]],72); q=np.linspace(0,1,72); ph=r.uniform(0,6.3); w=fala*ss(.3,.8,q); G.append(g+np.stack([w*np.cos(ph+obr*2*pi*q),w*np.sin(ph+obr*2*pi*q),0*q],-1))
    return np.array(G)
def grzywka(K=150,sd=8,bok=0):
    r=np.random.default_rng(abs(int(sd))); G=[]
    for k in range(K):
        x=r.uniform(-1,1); g=krzywa([(x*.35,-.25,1.17),(x*.52,-.62,1.02),(x*.64+bok*.1,-.86,.72),(x*.68+bok*.25,-.93,.40+.10*x*x+r.uniform(-.03,.03))],30); G.append(g)
    return np.array(G)
def luzne(sd=9,K=10,dol=-1.5):  # cienkie pasemka przy buzi
    r=np.random.default_rng(abs(int(sd))); G=[]
    for s in(-1,1):
        for k in range(K//2):
            f=r.uniform(); g=krzywa([(s*.55,-.55,.78),(s*.78,-.66,.35),(s*.86,-.62,-.3),(s*(.84+.05*f),-.62,-.9),(s*(.80+.1*f),-.68,dol-.2*f)],60); q=np.linspace(0,1,60); w=.09*ss(.3,.8,q); G.append(g+np.stack([w*np.cos(18*q+f),w*np.sin(18*q+f),0*q],-1))
    return np.array(G)
def fryzura(k):
    L=[]; add=lambda G,i=130,s=.08,sd=1,**a:L.append(kepy(G,i,s,sd,**a)); mot=[]
    if k=='fale': add(spad(420,5))
    if k=='proste': add(spad(380,5,-3.5,.0,1),130,.07)
    if k=='loki': add(spad(420,5,-2.7,.16,6.5,1.05),110,.055)
    if k=='warkocz': add(czapka((.15,1.0,-.35),480,1,zak=2.4)); L.append(warkocz([(.50,.45,-.85),(.95,.05,-1.25),(1.02,-.72,-1.75),(.82,-1.15,-2.5),(.72,-1.2,-3.5)],.21,900)); add(kitka((.72,-1.2,-3.5),-3.9,1,3),1,.01) if 0 else 0; mot=[((.72,-1.2,-3.45),.13)]
    if k=='dwa':
        add(ogon((s0:=0,0,0)),1) if 0 else 0
        for s in(-1,1): add(np.array([g for g in czapka((s*.72,.25,-.55),420,2+s,zak=2.2) if g[0][0]*s>0])); L.append(warkocz([(s*.70,.25,-.5),(s*.98,-.1,-1.0),(s*1.05,-.75,-1.7),(s*.95,-1.1,-2.4),(s*.9,-1.15,-3.2)],.17,700,sd=3+s)); mot.append(((s*.9,-1.15,-3.15),.11))
    if k=='kok': add(czapka((0,.32,1.22),460,3,zak=2.5)); L.append(kok((0,.25,1.42),.44)); add(luzne(K=6),60,.03)
    if k=='korona': 
        add(czapka((0,.95,.55),420,4,zak=2.5)); a=np.linspace(-1.9,1.9,14); L.append(warkocz([(.90*math.sin(x),.18-.50*math.cos(x)*.9,.55+.58*math.cos(x)) for x in a],.19,900,kon=1)); add(luzne(K=6),60,.03)
    if k=='pol': 
        add(spad(360,6,-3.1,.19,3.4),120); a=np.linspace(0,1,8)
        for s in(-1,1): L.append(warkocz([(s*(.25+.62*t),-.55+1.1*t,1.05-.65*t**1.6) for t in a],.10,450,sd=5+s,kon=.9))
    if k=='bob': add(spad(420,7,-1.15,.03,1.),120,.08)
    if k=='kucyk': add(czapka((.0,.45,1.15),460,5,zak=2.5)); add(kitka((.05,.42,1.25),-2.4,200,6,.42,.15,2.2,1),110,.07); mot=[((.1,.3,1.35),.17)]
    if k=='koczki':
        for s in(-1,1): add(np.array([g for g in czapka((s*.66,.25,.95),440,7+s,zak=2.5) if g[0][0]*s>-.02])); L.append(kok((s*.74,.2,1.12),.31,7000,sd=8+s))
        add(luzne(K=6,sd=3),60,.03)
    if k=='elegancki': add(czapka((0,1.0,-.1),420,6,zak=2.5)); L.append(kok((0,1.05,-.1),.5)); add(spad(1,1),1) if 0 else 0; add(luzne(K=12,dol=-1.9),80,.04)
    if k=='grzywka': add(spad(400,8,-3.3,.05,1.5),125); add(grzywka(),120,.05,zw=.3)
    if k=='krolewna': add(spad(380,9,-3.0,.24,4.2,1.12),130,.07); add(grzywka(90,5,1),110,.06,zw=.3)
    for p,rr in mot:
        if k in('warkocz','dwa'): add(ogon(np.array(p)),50,.035)
    P=[p for p in L if p is not None]
    for i,p in enumerate(P):
        pasma('w%d'%i,p,.0055,M['wlos']); q=p[::14]; pasma('l%d'%i,q+np.cumsum(rng.normal(0,.0055,q.shape),1),.0032,M['wlos'])
    for p,r in mot:  # aksamitna gumka z perla
        tube('g',[np.array(p)+[r*1.25*math.cos(a),r*1.25*math.sin(a)*.9,0] for a in np.linspace(0,2*pi,40)],.045,M['zloto'],12); kula(np.array(p)+[0,-r*1.35,0],.06,M['perla'])
# ---------- korony
def korona(k):
    W=1.25
    def pas(me,ka,hh=.1): 
        for h,r in((0,.026),(hh,.016)): tube('ob',[dia(a,h) for a in np.linspace(-W,W,90)],r,me,10)
        for a in np.linspace(-W,W,45): kula(dia(a,hh/2)+[0,-.01,0],.024,ka,gran=ka==M['krysz'])
    if k in('szafir','rubin','ametyst'):
        me=M['srebro'] if k!='rubin' else M['zloto']; ka=kamien(k); pas(me,M['krysz']); q={'szafir':1,'rubin':1.25,'ametyst':.8}[k]
        for i,(a0,h) in enumerate([(0,.62),(.30,.44),(.60,.32),(.88,.22),(1.12,.14)]):
            h*=q
            for s in((1,) if i==0 else (1,-1)):
                a=a0*s; w=.15
                for g in(-1,1): tube('l',krzywa([dia(a+g*w,.1),dia(a+g*w*.95,.1+h*.35),dia(a+g*w*.35,.1+h*.72),dia(a,.1+h)],30),.014 if k!='rubin' else .020,me,8); tube('l',krzywa([dia(a,.1),dia(a+g*w*.5,.1+h*.18),dia(a+g*w*.35,.1+h*.42),dia(a+g*.01,.1+h*.5)],24),.010,me,8)
                kula(dia(a,.1+h*.30)+[0,-.02,0],(.05*(1+h*.6),.035,.07*(1+h*.6)),ka)
                if k=='ametyst': plaski('s',[(x*.9,y) for x,y in GW],dia(a,.1+h+.08),(1,0,0),(0,0,1),.10 if i else .15,me,.25)
                else: kula(dia(a,.1+h+.04),.036 if i else .05,M['perla'])
    if k=='perly':
        for j,h in enumerate((0,.10,.20)):
            for a in np.linspace(-W,W,[41,45,41][j]): kula(dia(a,h*(.35+.65*math.cos(a))+.02),.05 if j==1 else .036,M['perla'])
        for a in(-.5,-.25,0,.25,.5): kula(dia(a,.33 if a==0 else .28),(.055,.05,.085),M['perla'])
        kula(dia(0,-.06)+[0,-.03,0],(.05,.03,.07),kamien('roz'))
    if k=='gwiazdy':
        pas(M['zloto'],M['perla'],.07)
        for a,h,r in((0,.50,.19),(.26,.34,.12),(-.26,.34,.12),(.5,.36,.13),(-.5,.36,.13),(.76,.22,.10),(-.76,.22,.10),(1.0,.2,.08),(-1.0,.2,.08)): tube('n',[dia(a,.06),dia(a,h-r*.6)],.010,M['zloto'],8); plaski('g',GW,dia(a,h),(math.cos(a),math.sin(a),0),(0,0,1),r,M['zloto'],.22); kula(dia(a,h)+[0,-r*.16,0],r*.24,M['krysz'],gran=True)
    if k=='snieg':
        pas(M['srebro'],M['krysz'],.07)
        for a,h,r in((0,.42,.27),(.36,.30,.18),(-.36,.30,.18),(.68,.22,.14),(-.68,.22,.14),(.96,.17,.10),(-.96,.17,.10)):
            c=dia(a,h); ex=np.array([math.cos(a),math.sin(a),0]); ez=np.array([0,0,1.])
            for q in range(6):
                f=q*pi/3+pi/6; v=ex*math.cos(f)+ez*math.sin(f); tube('p',[c,c+v*r],r*.055,M['srebro'],8); kula(c+v*r,r*.10,M['krysz'],gran=True)
                for t in(.45,.72):
                    for g in(-1,1): u=ex*math.cos(f+g)+ez*math.sin(f+g); tube('p',[c+v*r*t,c+v*r*t+u*r*.3*(1.25-t)],r*.04,M['srebro'],8)
            kula(c+[0,-.03,0],r*.17,kamien('akwa'))
    if k in('wianek','polne'):
        C_=[(.75,.05,.12),(.85,.30,.36),(.9,.72,.62)] if k=='wianek' else [(.85,.82,.75),(.45,.25,.65),(.85,.45,.08)]; r_=np.random.default_rng(3)
        for i,a in enumerate(np.linspace(-1.35,1.35,17)):
            p=dia(a,.06+.03*(i%2)); d=(math.sin(a)*.8,-math.cos(a),.45); s=(.17 if i%2==0 else .125)*(1.12-.15*abs(a)); roza(p,d,s*1.15,C_[i%3],i)
            for g in(-1,1): listek(dia(a+.06*g,.05),(math.cos(a)*g*.8+.2*r_.normal(),-.3,.5*r_.normal()+.5*(1 if i%2 else -1)),r_.uniform(.18,.27),[(.06,.2,.05),(.12,.28,.08)][i%2])
    if k=='laur':
        tube('o',[dia(a,.03) for a in np.linspace(-W,W,90)],.018,M['zloto'],10)
        for s in(-1,1):
            for i,a in enumerate(np.linspace(.07,1.22,12)):
                for g in(-1,1): listek(dia(a*s,.03),(-s*.75*math.cos(a),-.25,.75*g+.25),.26-.008*i,mat=M['zloto'],sz=.24)
                kula(dia(a*s+.03*s,.07)+[0,-.04,0],.024,M['perla'])
        kula(dia(0,.06)+[0,-.05,0],(.075,.05,.095),kamien('szmaragd'))
    if k=='motyle':
        pas(M['zloto'],M['perla'],.06); mm=[prosty('m%d'%i,c,.3,.35,Coat_Weight=.8) for i,c in enumerate([(.35,.12,.75),(.85,.25,.5),(.1,.4,.8)])]
        for i,(a,h,r) in enumerate(((0,.34,.25),(.38,.26,.18),(-.38,.26,.18),(.70,.2,.15),(-.70,.2,.15),(1.0,.14,.12),(-1.0,.14,.12))): motyl(dia(a,h),(math.cos(a),math.sin(a),.12*math.sin(a*3)),(0,-.2,1),r,mm[i%3],.35)
