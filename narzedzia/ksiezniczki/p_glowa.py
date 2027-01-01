import bpy, numpy as np, math, sys, json
from mathutils import Vector
JOB=sys.argv[1]; S=float(sys.argv[2]); SP=int(sys.argv[3]); OUT=sys.argv[4]
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; col=sc.collection
rng=np.random.default_rng(7); pi=math.pi
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def siatka(name,P,mat,wrap=False,thick=0,sub=0):
    n,m,_=P.shape; V=P.reshape(-1,3); I=np.arange(n*m).reshape(n,m)
    a=I[:-1,:-1];b=I[:-1,1:];c=I[1:,1:];d=I[1:,:-1]; F=np.stack([a,b,c,d],-1).reshape(-1,4)
    me=bpy.data.meshes.new(name); me.from_pydata(V.tolist(),[],F.tolist())
    uv=me.uv_layers.new(name='UV'); gu=np.linspace(0,1,m); gv=np.linspace(0,1,n)
    L=F.reshape(-1); U=np.stack([gu[L%m],1-gv[L//m]],-1).astype('f'); uv.data.foreach_set('uv',U.ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(F)); me.update()
    o=bpy.data.objects.new(name,me); col.objects.link(o); me.materials.append(mat)
    if thick: k=o.modifiers.new('s','SOLIDIFY'); k.thickness=thick
    if sub: k=o.modifiers.new('b','SUBSURF'); k.levels=k.render_levels=sub
    return o
def tkanina(name,base,haft=None,sheen=0,rough=.38,aniso=.5,splot=900,nit=(.86,.9,.97),weave=.03,met=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']
    b.inputs['Base Color'].default_value=(*base,1); b.inputs['Roughness'].default_value=rough; b.inputs['Anisotropic'].default_value=aniso
    b.inputs['Sheen Weight'].default_value=sheen; b.inputs['Sheen Roughness'].default_value=.35; b.inputs['Sheen Tint'].default_value=(*[min(1,x*2.2+.15) for x in base],1)
    b.inputs['Specular IOR Level'].default_value=.45; b.inputs['Metallic'].default_value=met
    uv=N.new('ShaderNodeTexCoord'); ns=N.new('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value=splot; ns.inputs['Detail'].default_value=1
    L.new(uv.outputs['Object'],ns.inputs['Vector']) ; ns.inputs['Scale'].default_value=60
    bp=N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=weave; bp.inputs['Distance'].default_value=.02; L.new(ns.outputs['Fac'],bp.inputs['Height']); last=bp
    mp=N.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1,1,.28); L.new(uv.outputs['Object'],mp.inputs['Vector']); n3=N.new('ShaderNodeTexNoise'); n3.inputs['Scale'].default_value=3.2; n3.inputs['Detail'].default_value=3; n3.inputs['Distortion'].default_value=.9; L.new(mp.outputs['Vector'],n3.inputs['Vector']); b0=N.new('ShaderNodeBump'); b0.inputs['Strength'].default_value=.38 if aniso else .2; b0.inputs['Distance'].default_value=.10; L.new(n3.outputs['Fac'],b0.inputs['Height']); L.new(b0.outputs['Normal'],bp.inputs['Normal'])
    if haft:
        im=N.new('ShaderNodeTexImage'); im.image=bpy.data.images.load('/home/claude/suknie/'+haft); im.image.colorspace_settings.name='Non-Color'; L.new(uv.outputs['UV'],im.inputs['Vector'])
        wv=N.new('ShaderNodeTexWave'); wv.inputs['Scale'].default_value=38; wv.inputs['Distortion'].default_value=3; L.new(uv.outputs['Object'],wv.inputs['Vector'])
        b2=N.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.9; b2.inputs['Distance'].default_value=.05; L.new(im.outputs['Color'],b2.inputs['Height']); L.new(bp.outputs['Normal'],b2.inputs['Normal'])
        s=N.new('ShaderNodeBsdfPrincipled'); s.inputs['Base Color'].default_value=(*nit,1); s.inputs['Metallic'].default_value=.85; s.inputs['Roughness'].default_value=.3
        b3=N.new('ShaderNodeBump'); b3.inputs['Strength'].default_value=.35; b3.inputs['Distance'].default_value=.02; L.new(wv.outputs['Fac'],b3.inputs['Height']); L.new(b2.outputs['Normal'],b3.inputs['Normal']); L.new(b3.outputs['Normal'],s.inputs['Normal'])
        mx=N.new('ShaderNodeMixShader'); L.new(im.outputs['Color'],mx.inputs[0]); L.new(b.outputs[0],mx.inputs[1]); L.new(s.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],N['Material Output'].inputs['Surface']); last=b2
    L.new(last.outputs['Normal'],b.inputs['Normal']); return m
def prosty(name,c,r=.3,metal=0,**k):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metal
    for a,v in k.items(): b.inputs[a.replace('_',' ')].default_value=v
    return m
def wlos(name,c=None,mel=None,red=.5,rough=.3,rr=.35,coat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; N=m.node_tree.nodes; N.remove(N['Principled BSDF']); h=N.new('ShaderNodeBsdfHairPrincipled')
    if c: h.parametrization='COLOR'; h.inputs['Color'].default_value=(*c,1)
    else: h.parametrization='MELANIN'; h.inputs['Melanin'].default_value=mel; h.inputs['Melanin Redness'].default_value=red; h.inputs['Random Color'].default_value=.35
    h.inputs['Roughness'].default_value=rough; h.inputs['Radial Roughness'].default_value=rr; h.inputs['Random Roughness'].default_value=.2
    m.node_tree.links.new(h.outputs[0],N['Material Output'].inputs['Surface']); return m
def pasma(name,P,r,mat):  # P: (ile, punkty, 3)
    n,k,_=P.shape; c=bpy.data.hair_curves.new(name); c.add_curves([k]*n)
    c.attributes['position'].data.foreach_set('vector',P.astype('f').ravel())
    ra=c.attributes.get('radius') or c.attributes.new('radius','FLOAT','POINT'); t=np.linspace(0,1,k); ra.data.foreach_set('value',np.tile(r*(1-.75*t**2),n).astype('f'))
    o=bpy.data.objects.new(name,c); col.objects.link(o); c.materials.append(mat); return o
def futro(name,path,R,mat,n,dl=.3,r=.0045,spad=.25,kepki=900,flat=None):
    path=np.asarray(path,float); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]; t=rng.uniform(0,d[-1],kepki)
    def at(q): return np.stack([np.interp(q,d,path[:,i]) for i in range(3)],-1)
    def fr(q): T=at(q+.03)-at(q-.03); T/=np.linalg.norm(T,axis=1,keepdims=True)+1e-9; up=np.array([.13,.2,1.]); A=np.cross(T,up); A/=np.linalg.norm(A,axis=1,keepdims=True)+1e-9; return T,A,np.cross(T,A)
    def prom(q): return R*np.clip(np.minimum(q,d[-1]-q)/.12+.45,0,1)
    k=rng.integers(0,kepki,n); q=np.clip(t[k]+rng.normal(0,.035,n),0,d[-1]); an=rng.uniform(0,2*pi,kepki); a=an[k]+rng.normal(0,.2,n)
    T,A,B=fr(q); N=A*np.cos(a)[:,None]+B*np.sin(a)[:,None]; C=at(q); rr=prom(q)[:,None]; p0=C+N*rr
    Tc,Ac,Bc=fr(t); Nc=Ac*np.cos(an)[:,None]+Bc*np.sin(an)[:,None]; dr=Nc+Tc*rng.normal(0,.45,kepki)[:,None]+rng.normal(0,.3,(kepki,3))+np.array([0,-.1,-spad]); dr/=np.linalg.norm(dr,axis=1,keepdims=True)
    le=dl*rng.uniform(.7,1.15,n)[:,None]; tip=at(t)+Nc*prom(t)[:,None]+dr*dl; tip=tip[k]
    P=[]
    for s in np.linspace(0,1,6): 
        x=p0+(N*(1-s*.5)+dr[k]*s)*le*s; x=x*(1-.45*s**1.5)+(tip+ (x-tip)*.55)*(.45*s**1.5); x[:,2]-=spad*.18*s*s; P.append(x)
    P=np.stack(P,1)+rng.normal(0,.006,(n,6,3))*np.linspace(0,1,6)[None,:,None]; pasma(name,P,r,mat)
    tube(name+'r',path,np.array([R*.93*min(1,min(x,d[-1]-x)/.12+.45) for x in d]),M['podfutro'])
def rama(path):
    path=np.asarray(path,float); T=np.gradient(path,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); A=[]; a=np.cross(T[0],[.1,.3,1.]); 
    for t in T: a=a-t*np.dot(a,t); a/=np.linalg.norm(a); A.append(a.copy())
    A=np.array(A); return path,T,A,np.cross(T,A)
def tube(name,path,r,mat,m=24,f=None,thick=0):
    C,T,A,B=rama(path); n=len(C); r=np.broadcast_to(r,(n,)); th=np.linspace(0,2*pi,m); R=r[:,None]*np.ones((1,m)); 
    if f is not None: R=R*f(np.linspace(0,1,n)[:,None],th[None,:])
    return siatka(name,C[:,None]+A[:,None]*(R*np.cos(th))[...,None]+B[:,None]*(R*np.sin(th))[...,None],mat)
def krzywa(pk,n=80):
    pk=np.asarray(pk,float); k=len(pk); e=np.vstack([2*pk[0]-pk[1],pk,2*pk[-1]-pk[-2]]); O=[]
    for x in np.linspace(0,k-1-1e-6,n):
        i=int(x); t=x-i; a,b,c,d=e[i:i+4]; O.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(O)
M={}
def kula(p,r,mat,seg=16,gran=False):
    me=bpy.data.meshes.get(f'k{mat.name}{gran}')
    if not me:
        import bmesh; b=bmesh.new(); (bmesh.ops.create_icosphere(b,subdivisions=1,radius=1) if gran else bmesh.ops.create_uvsphere(b,u_segments=seg,v_segments=seg//2+2,radius=1)); me=bpy.data.meshes.new(f'k{mat.name}{gran}'); b.to_mesh(me); b.free(); me.materials.append(mat)
        if not gran: me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    o=bpy.data.objects.new('k',me); o.location=p; o.scale=(r,)*3 if np.isscalar(r) else r; col.objects.link(o); return o
def faldy(th,z01,k,seed):
    r=np.random.default_rng(seed); f=0
    for i,(q,a) in enumerate(k):
        ph=r.uniform(0,2*pi); dr=r.uniform(-.5,.5); w=th*q+ph+dr*z01*2+.55*np.sin(th*r.integers(2,5)+r.uniform(0,6)); f=f+a*(1-2*np.abs(np.sin(w/2))**1.35)
    return f
Z=[-1.25,-1.5,-1.72,-1.9,-2.1,-2.5,-3.0,-3.5,-4.05,-4.3]; RX=[.43,.47,.72,1.18,1.36,1.27,1.16,1.03,.95,1.02]; RY=[.42,.45,.52,.62,.72,.78,.76,.70,.68,.74]; YC=[.12,.1,.08,.06,.03,0,0,0,0,0]
def cialo(z,i): 
    from numpy import interp; zz=np.array(Z)[::-1]; return interp(z,zz,np.array([RX,RY,YC][i])[::-1])
def gl(a): 
    k=np.ones(9)/9; return np.convolve(np.pad(a,4,'edge'),k,'valid')
def dia(a,h): R=1.0; x=R*.90*math.sin(a); y=.15-R*1.02*math.cos(a); e=np.array([x,y,.60]); return e+np.array([0,.28*(math.cos(a))*1.0+.05*h,.33*math.cos(a)**1.0+h*.96])
