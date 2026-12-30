import bpy,math,numpy as np,itertools
from mathutils import Vector,Quaternion,Matrix
from mathutils.kdtree import KDTree
DF=bpy.utils.system_resource('DATAFILES')+'/studiolights/world/'
def reset(res=256,spl=96,transp=True,world='studio.exr',ws=.55,exp=0):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
    s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=spl;s.cycles.use_denoising=True
    s.render.resolution_x=s.render.resolution_y=res;s.render.film_transparent=transp
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=exp
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;n=w.node_tree;e=n.nodes.new('ShaderNodeTexEnvironment');e.image=bpy.data.images.load(DF+world)
    b=next((x for x in n.nodes if x.type=='BACKGROUND'),None) or n.nodes.new('ShaderNodeBackground');o=next((x for x in n.nodes if x.type=='OUTPUT_WORLD'),None) or n.nodes.new('ShaderNodeOutputWorld')
    n.links.new(e.outputs[0],b.inputs[0]);n.links.new(b.outputs[0],o.inputs[0]);b.inputs[1].default_value=ws
    return s
def cam(loc,tgt=(0,0,0),lens=70,fstop=None,foc=None):
    c=bpy.data.cameras.new('c');c.lens=lens;o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.camera=o
    if fstop:c.dof.use_dof=True;c.dof.aperture_fstop=fstop;c.dof.focus_distance=(Vector(foc or tgt)-Vector(loc)).length
def area(loc,p,size=2,col=(1,1,1),tgt=(0,0,0)):
    l=bpy.data.lights.new('l','AREA');l.energy=p;l.size=size;l.color=col;o=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(o);o.location=loc
    o.rotation_euler=(Vector(tgt)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def studio(k=1):
    area((-3,-3.5,4.5),420*k,2.2);area((4,-2,1.5),90*k,3,(.85,.92,1));area((2.5,4,3),420*k,2,(.9,.95,1));area((-4,3,1),200*k,1.5)
def mat(name='m',color=(1,1,1),attr=None,bump=None,**k):
    """bump=(typ,skala,sila)"""
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=(*color,1)
    for a,v in k.items():b.inputs[a.replace('_',' ')].default_value=v
    if attr:
        a=t.nodes.new('ShaderNodeAttribute');a.attribute_name=attr;t.links.new(a.outputs['Color'],b.inputs['Base Color'])
    if bump:
        tc=t.nodes.new('ShaderNodeTexCoord');x=t.nodes.new('ShaderNodeTexVoronoi' if bump[0]=='v' else 'ShaderNodeTexNoise');x.inputs['Scale'].default_value=bump[1]
        u=t.nodes.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump[2];u.inputs['Distance'].default_value=.02
        t.links.new(tc.outputs['Object'],x.inputs['Vector']);t.links.new(x.outputs[0],u.inputs['Height']);t.links.new(u.outputs[0],b.inputs['Normal'])
        if bump[0]=='v':u.invert=True
    return m
def mesh(v,f,m=None,smooth=True,col=None,name='o'):
    me=bpy.data.meshes.new(name);me.from_pydata([tuple(x) for x in v],[],[tuple(int(i) for i in x) for x in f]);
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    if col is not None:
        a=me.color_attributes.new('col','FLOAT_COLOR','POINT');a.data.foreach_set('color',np.c_[col,np.ones(len(col))].astype('f').ravel())
    me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o)
    if m:me.materials.append(m)
    return o
_ico=None
def sphere(sub=8):
    global _ico
    if _ico is None:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1);o=bpy.context.object;me=o.data
        v=np.empty(len(me.vertices)*3,'f');me.vertices.foreach_get('co',v);f=np.empty(len(me.loops),'i');me.loops.foreach_get('vertex_index',f)
        bpy.data.objects.remove(o);v=v.reshape(-1,3).astype(float);_ico=(v/np.linalg.norm(v,axis=1)[:,None],f.reshape(-1,3))
    return _ico
def sm(x,a,b):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def lin(h):
    c=np.array([int(h[i:i+2],16)/255 for i in(0,2,4)]);return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def rot(o,e,loc=(0,0,0),s=1):
    o.rotation_euler=[math.radians(a) for a in e];o.location=loc;o.scale=(s,s,s);return o
def soccer():
    p,f=sphere();g=(1+5**.5)/2
    V=np.array([q for a in(-1,1) for b in(-g,g) for q in((0,a,b),(a,b,0),(b,0,a))],float);V/=np.linalg.norm(V[0])
    d=np.linalg.norm(V[0]-V[1:],axis=1).min();F=[(V[i]+V[j]+V[k]) for i,j,k in itertools.combinations(range(12),3) if max(np.linalg.norm(V[i]-V[j]),np.linalg.norm(V[j]-V[k]),np.linalg.norm(V[i]-V[k]))<d*1.05]
    F=np.array(F);F/=np.linalg.norm(F,axis=1)[:,None]
    C=np.r_[V,F];h=np.r_[np.full(12,.9393),np.full(20,.9149)]
    q=p@C.T/h;i=q.argmax(1);s=np.sort(q,axis=1);e=s[:,-1]-s[:,-2]
    r=1-.03*(1-sm(e,0,.05))+.012*sm(e,.03,.25)
    c=np.where((i<12)[:,None],lin('101114'),lin('f4f4f2'));c=c*(.45+.55*sm(e,0,.022))[:,None]
    return mesh(p*r[:,None],f,mat(attr='col',Roughness=.34,Coat_Weight=.35,Coat_Roughness=.2,bump=('n',90,.05)),col=c)
def basket():
    p,f=sphere();x,y,z=p.T
    d=np.minimum(np.abs(x),np.abs(z))
    # boczne luki: okregi wokol osi x, lekko splaszczone
    n=np.sqrt(y*y+z*z)+1e-9;l=np.abs(np.arccos(np.clip(np.abs(x),0,1))-np.radians(50)-.17*(y*y-z*z)/n**2)
    d=np.minimum(d,l);k=sm(d,.012,.034);r=1-.022*(1-k)+.006*sm(d,.03,.2)
    c=lin('17120f')*(1-k)[:,None]+lin('d9651b')*k[:,None]
    return mesh(p*r[:,None],f,mat(attr='col',Roughness=.48,Coat_Weight=.12,Coat_Roughness=.35,bump=('v',46,.55)),col=c)
def volley():
    p,f=sphere();a=np.abs(p);m=a.argmax(1);n=len(p);I=np.arange(n);u=p[I,(m+1)%3]/a[I,m];w=p[I,(m+2)%3]/a[I,m]
    u=np.arctan(u)/(math.pi/4);w=np.arctan(w)/(math.pi/4);s=np.where(u<-1/3,0,np.where(u>1/3,2,1))
    e=np.minimum(np.minimum(np.abs(u-1/3),np.abs(u+1/3)),np.minimum(1-np.abs(u),1-np.abs(w)))
    r=1-.026*(1-sm(e,0,.075))+.01*sm(e,.05,.33)
    P=np.array([lin('1f4fb0'),lin('f6f5f0'),lin('f5c21c')]);c=P[s]*(.5+.5*sm(e,0,.03))[:,None]
    return mesh(p*r[:,None],f,mat(attr='col',Roughness=.42,Coat_Weight=.2,Coat_Roughness=.3,bump=('v',120,.12)),col=c)
def hairs(P,N,L,rad,m,seed=1,droop=.5):
    rng=np.random.default_rng(seed);n=len(P);h=bpy.data.hair_curves.new('h');h.add_curves([4]*n)
    j=rng.normal(size=(n,3))*droop;D=N+j;D/=np.linalg.norm(D,axis=1)[:,None];j2=rng.normal(size=(n,3))*droop*.8;L=L*rng.uniform(.6,1.2,n)[:,None]
    Q=np.stack([P,P+D*L*.35,P+D*L*.7+j2*L*.15,P+D*L+j2*L*.45],1).reshape(-1,3).astype('f')
    h.attributes['position'].data.foreach_set('vector',Q.ravel())
    a=h.attributes.get('radius') or h.attributes.new('radius','FLOAT','POINT');a.data.foreach_set('value',np.tile(np.array([1,.8,.5,.15],'f')*rad,n))
    h.materials.append(m);o=bpy.data.objects.new('h',h);bpy.context.collection.objects.link(o);return o
def tennisball(n=60000):
    p,f=sphere();t=np.linspace(0,2*math.pi,2400,endpoint=False);a,b=.72,.28;c=2*math.sqrt(a*b)
    S=np.c_[a*np.cos(t)+b*np.cos(3*t),a*np.sin(t)-b*np.sin(3*t),c*np.sin(2*t)];S/=np.linalg.norm(S,axis=1)[:,None]
    k=KDTree(len(S));[k.insert(x,i) for i,x in enumerate(S)];k.balance();d=np.array([k.find(x)[2] for x in p]);w=sm(d,.05,.075)
    col=lin('eeeee2')*(1-w)[:,None]+lin('c4dc1e')*w[:,None];r=1-.03*(1-w)
    o=mesh(p*r[:,None],f,mat(attr='col',Roughness=.95,Sheen_Weight=.5,bump=('n',40,.4)),col=col)
    rng=np.random.default_rng(3);i=rng.choice(np.where(d>.075)[0],n,replace=True)
    hh=hairs(p[i],p[i],.055,.0035,mat('fz',lin('d3ea2c'),Roughness=.9),droop=.9);hh.parent=o;return o
def tube(pts,r,m,closed=False,res=12,flat=1):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=res;c.use_fill_caps=True;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for q,x in zip(s.points,pts):q.co=(*x,1)
    s.use_cyclic_u=closed;s.use_smooth=True;c.materials.append(m);o=bpy.data.objects.new('t',c);bpy.context.collection.objects.link(o);return o
def group(os):
    e=bpy.data.objects.new('g',None);bpy.context.collection.objects.link(e)
    for o in os:o.parent=e
    return e
def racket():
    red=mat('r',lin('c5161d'),Roughness=.22,Coat_Weight=1);blk=mat('b',lin('15161a'),Roughness=.3,Coat_Weight=.8);st=mat('s',lin('f3f0df'),Roughness=.4);gr=mat('g',lin('ece9e2'),Roughness=.75,bump=('n',30,.3))
    t=np.linspace(0,2*math.pi,120,endpoint=False);A,B=.86,1.1;o=[]
    ring=np.c_[A*np.cos(t),0*t,B*np.sin(t)];o.append(tube(ring,.075,red,True));o.append(tube(ring*[.955,1,.965],.055,blk,True))
    for x in np.linspace(-.72,.72,15):h=B*math.sqrt(1-(x/A)**2);o.append(tube([(x,.008,-h),(x,.008,h)],.0085,st,res=3))
    for z in np.linspace(-.94,.94,18):h=A*math.sqrt(1-(z/B)**2);o.append(tube([(-h,-.008,z),(h,-.008,z)],.0085,st,res=3))
    for s in(-1,1):
        q=[(s*.60*(1-u)**1.3+s*.05,0,-.80-u*.95) for u in np.linspace(0,1,20)];o.append(tube(q,.07,red))
    o.append(tube([(0,0,-1.7),(0,0,-2.0)],.095,red));o.append(tube([(0,0,-1.95),(0,0,-2.95)],.115,gr))
    for i in range(9):pass
    h=np.linspace(0,1,260);o.append(tube(np.c_[.118*np.cos(h*44),.118*np.sin(h*44),-1.97-h*.95],.008,mat('g2',lin('9c988e'),Roughness=.8),res=3));o.append(tube([(0,0,-2.92),(0,0,-3.02)],.135,blk));return group(o)
def box(sx,sy,sz,m,bev=.03,loc=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1);o=bpy.context.object;o.scale=(sx,sy,sz);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.location=loc
    b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=5;o.data.materials.append(m);[setattr(p,'use_smooth',True) for p in o.data.polygons];return o
def ribbon(path,up,w,h,m,bev=.02):
    """listwa o przekroju w x h wzdluz sciezki; w, h moga byc tablicami"""
    P=np.array(path,float);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1)[:,None];U=np.array(up,float);U=U-(T@U)[:,None]*T if U.ndim==1 else U;U/=np.linalg.norm(U,axis=1)[:,None];S=np.cross(T,U);n=len(P);w=np.broadcast_to(w,n);h=np.broadcast_to(h,n)
    v=[];K=24;a=np.linspace(0,2*math.pi,K,endpoint=False);ca,sa=np.cos(a),np.sin(a);q=.35;cx=np.sign(ca)*abs(ca)**q;sx=np.sign(sa)*abs(sa)**q
    for i in range(n):v+=list(P[i]+S[i]*(cx*w[i]/2)[:,None]+U[i]*(sx*h[i]/2)[:,None])
    f=[(i*K+j,i*K+(j+1)%K,(i+1)*K+(j+1)%K,(i+1)*K+j) for i in range(n-1) for j in range(K)]+[tuple(range(K))[::-1],tuple((n-1)*K+j for j in range(K))]
    return mesh(v,f,m)
def puck(m=None):
    n=160;z=np.array([-.17,-.17,-.15,.15,.17,.17]);r=np.array([0,.47,.5,.5,.47,0]);t=np.linspace(0,2*math.pi,n,endpoint=False)
    v=[(R*math.cos(a)*(1+.012*(j%2)*(R==.5)),R*math.sin(a)*(1+.012*(j%2)*(R==.5)),Z) for Z,R in zip(z,r) for j,a in enumerate(t)]
    f=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(5) for j in range(n)]
    return mesh(v,f,mat('p',lin('1b1c20'),Roughness=.5,bump=('n',60,.15)),smooth=False)
def stick():
    wood=mat('k',lin('d8262c'),Roughness=.25,Coat_Weight=.8);tape=mat('t',lin('f2f2ee'),Roughness=.85,bump=('n',25,.5));blk=mat('bk',lin('1a1b20'),Roughness=.7)
    d=Vector((.62,0,1)).normalized();sh=[tuple(d*u) for u in np.linspace(.1,2.5,30)];o=[ribbon(sh,(0,1,0),.25,.17,wood)]
    o.append(ribbon([tuple(d*u) for u in np.linspace(2.05,2.55,10)],(0,1,0),.27,.19,blk))
    u=np.linspace(0,1,40);p=np.c_[.12-1.15*u,-.14*u**2.2,.06+.03*u];h=np.interp(u,[0,.1,.85,.95,1],[.28,.4,.45,.4,.22]);o.append(ribbon(p,(0,0,1),.1,h,wood))
    k=u>.3;o.append(ribbon(p[k],(0,0,1),.112,h[k]+.012,tape))
    return group(o)
def skis():
    o=[]
    for s,c in((-1,'d5202a'),(1,'d5202a')):
        u=np.linspace(0,1,90);z=-1.45+2.95*u;y=.02+.42*np.clip((u-.86)/.14,0,1)**2-.0*u;w=np.interp(u,[0,.02,.5,.9,.97,1],[.27,.42,.33,.45,.34,.09])
        P=np.c_[0*u,-y,z];g=[ribbon(P,(0,-1,0),w,.05,mat('sk',lin(c),Roughness=.18,Coat_Weight=1))]
        k=(u>.62)&(u<.84);g.append(ribbon(P[k]+[0,-.004,0],(0,-1,0),w[k]*1.0,.056,mat('sk2',lin('f5f5f2'),Roughness=.2,Coat_Weight=1)));k=(u>.08)&(u<.24);g.append(ribbon(P[k]+[0,-.004,0],(0,-1,0),w[k]*1.0,.056,mat('sk3',lin('1b1d24'),Roughness=.2,Coat_Weight=1)))
        bl=mat('bd',lin('17181d'),Roughness=.35);al=mat('al',lin('c9ced6'),Metallic=1,Roughness=.25)
        g+=[box(.3,.18,.26,bl,.04,(0,-.13,.12)),box(.27,.22,.28,bl,.04,(0,-.15,-.52)),box(.12,.05,.5,al,.015,(0,-.07,-.2)),box(.1,.1,.12,al,.03,(0,-.24,-.52))]
        e=group(g);rot(e,(0,17*s,0),(0,.16*s,0));o.append(e)
    return group(o)
def fig(o):bpy.context.view_layer.update()
def render(f):bpy.context.scene.render.filepath=f;bpy.ops.render.render(write_still=True)
